from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.db.models import Prefetch, Q
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from Home.models import Applicant, Department, Notice, Result, ResultItem, Routine, Semester
from University.common import error_response, get_field_errors, json_body, success_response
from University.payloads import (
    serialize_applicant,
    serialize_department,
    serialize_notice,
    serialize_result_bundle,
    serialize_routine,
    serialize_semester,
)


def get_department(value):
    if not value:
        raise ValidationError({"preferred_department": "Department is required."})
    try:
        return Department.objects.get(Q(code=value) | Q(name=value))
    except Department.DoesNotExist as exc:
        raise ValidationError({"preferred_department": "Selected department does not exist."}) from exc


@require_http_methods(["GET"])
def departments_view(request):
    departments = Department.objects.all()
    return success_response([serialize_department(item) for item in departments])


@require_http_methods(["GET"])
def semesters_view(request):
    semesters = Semester.objects.all()
    return success_response([serialize_semester(item) for item in semesters])


@csrf_exempt
@require_http_methods(["POST"])
def apply_now_view(request):
    try:
        payload = json_body(request)
        payload["preferred_department"] = get_department(payload.get("preferred_department"))
        applicant = Applicant.objects.create(**payload)
        return success_response(serialize_applicant(applicant), "Application submitted successfully.", status=201)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate data detected.", {"database": [str(exc)]}, 400)


@require_http_methods(["GET"])
def notices_view(request):
    queryset = Notice.objects.all()
    notice_type = request.GET.get("type")
    if notice_type:
        queryset = queryset.filter(notice_type=notice_type)
    return success_response([serialize_notice(item) for item in queryset])


@require_http_methods(["GET"])
def notice_detail_view(request, notice_id):
    try:
        notice = Notice.objects.get(pk=notice_id)
    except Notice.DoesNotExist:
        return error_response("Notice not found.", status=404)
    return success_response(serialize_notice(notice))


@require_http_methods(["GET"])
def routine_view(request):
    queryset = Routine.objects.select_related("department", "semester")
    department = request.GET.get("department")
    semester = request.GET.get("semester")
    if department:
        queryset = queryset.filter(department_id=department)
    if semester:
        queryset = queryset.filter(Q(semester_id=semester) | Q(semester__title=semester))
    return success_response([serialize_routine(item) for item in queryset])


@require_http_methods(["GET"])
def public_result_search_view(request):
    student_id = request.GET.get("student_id", "").strip()
    if not student_id:
        return error_response("student_id is required.", status=400)

    results = (
        Result.objects.filter(student__student_id__iexact=student_id)
        .select_related("semester", "department", "student")
        .prefetch_related(Prefetch("items", queryset=ResultItem.objects.select_related("semester")))
        .order_by("semester_id", "exam")
    )
    bundle = serialize_result_bundle(results)
    if not bundle:
        return error_response("No results found.", status=404)
    return success_response(bundle)
