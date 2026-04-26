from decimal import Decimal

from django.db.models import Prefetch, Q
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from Admin.models import FeeNote, OneTimeFee, SemesterFee
from Home.models import Notice, Result, ResultItem, Routine
from Student.models import Student
from University.common import (
    error_response,
    json_body,
    login_student,
    logout_student,
    student_required,
    success_response,
    sync_student_running_semester,
    verify_password,
)
from University.payloads import (
    serialize_fee_note,
    serialize_one_time_fee,
    serialize_result_bundle,
    serialize_routine,
    serialize_semester_fee,
    serialize_student,
)


def get_logged_in_student(request):
    student_id = request.session.get("student_id")
    if not student_id:
        return None
    student = (
        Student.objects.select_related("department", "semester")
        .filter(pk=student_id)
        .first()
    )
    if student:
        sync_student_running_semester(student)
        student.refresh_from_db()
    return student


@csrf_exempt
@require_http_methods(["POST"])
def student_login_view(request):
    payload = json_body(request)
    identifier = (payload.get("identifier") or "").strip()
    password = payload.get("password") or ""

    if not identifier or not password:
        return error_response("Identifier and password are required.", status=400)

    student = Student.objects.filter(
        Q(student_id=identifier) | Q(email=identifier) | Q(mobile_no=identifier)
    ).first()
    if not student or not verify_password(password, student.password_hash):
        return error_response("Invalid student credentials.", status=401)

    login_student(request, student)
    return success_response(
        {
            "role": "student",
            "student": serialize_student(student),
        },
        "Student login successful.",
    )


@csrf_exempt
@require_http_methods(["POST"])
def student_logout_view(request):
    logout_student(request)
    return success_response(message="Student logged out successfully.")


@require_http_methods(["GET"])
def student_session_view(request):
    if not request.session.get("student_id"):
        return error_response("No active student session.", status=401)

    student = get_logged_in_student(request)
    if not student:
        logout_student(request)
        return error_response("No active student session.", status=401)

    return success_response(
        {
            "role": "student",
            "student": serialize_student(student),
        }
    )


@student_required
@require_http_methods(["GET"])
def student_dashboard_view(request):
    student = get_logged_in_student(request)
    if not student:
        logout_student(request)
        return error_response("Student not found.", status=404)

    one_time_unpaid = OneTimeFee.objects.filter(student=student, payment_status="Unpaid")
    semester_unpaid = SemesterFee.objects.filter(student=student, payment_status="Unpaid")
    routines = Routine.objects.filter(department=student.department, semester=student.semester)

    unpaid_one_time_amount = sum(Decimal(str(item.amount)) for item in one_time_unpaid)
    unpaid_semester_amount = sum(Decimal(str(item.amount)) for item in semester_unpaid)

    return success_response(
        {
            "student": serialize_student(student),
            "summary": {
                "result_count": student.results.count(),
                "routine_count": routines.count(),
                "notice_count": Notice.objects.count(),
                "unpaid_one_time_count": one_time_unpaid.count(),
                "unpaid_semester_count": semester_unpaid.count(),
                "unpaid_one_time_amount": float(unpaid_one_time_amount),
                "unpaid_semester_amount": float(unpaid_semester_amount),
                "total_unpaid_amount": float(unpaid_one_time_amount + unpaid_semester_amount),
            },
        }
    )


@student_required
@require_http_methods(["GET"])
def student_profile_view(request):
    student = get_logged_in_student(request)
    if not student:
        logout_student(request)
        return error_response("Student not found.", status=404)

    return success_response(serialize_student(student))


@student_required
@require_http_methods(["GET"])
def student_results_view(request):
    student = get_logged_in_student(request)
    if not student:
        logout_student(request)
        return error_response("Student not found.", status=404)

    queryset = (
        Result.objects.filter(student=student)
        .select_related("student", "department", "semester")
        .prefetch_related(Prefetch("items", queryset=ResultItem.objects.select_related("semester")))
        .order_by("semester_id", "exam", "result_id")
    )

    return success_response(serialize_result_bundle(queryset) or {"student": serialize_student(student), "semesters": []})


@student_required
@require_http_methods(["GET"])
def student_routine_view(request):
    student = get_logged_in_student(request)
    if not student:
        logout_student(request)
        return error_response("Student not found.", status=404)

    queryset = Routine.objects.select_related("department", "semester").filter(department=student.department)
    semester_value = request.GET.get("semester")
    if semester_value:
        queryset = queryset.filter(Q(semester_id=semester_value) | Q(semester__title=semester_value))

    return success_response([serialize_routine(item) for item in queryset])


@student_required
@require_http_methods(["GET"])
def student_fees_view(request):
    student = get_logged_in_student(request)
    if not student:
        logout_student(request)
        return error_response("Student not found.", status=404)

    one_time_fees = list(
        OneTimeFee.objects.select_related("department")
        .filter(student=student)
        .order_by("fee_type")
    )
    semester_fees = list(
        SemesterFee.objects.select_related("department", "semester")
        .filter(student=student)
        .order_by("semester_id", "fee_type")
    )
    fee_notes = list(
        FeeNote.objects.select_related("semester")
        .filter(student=student)
        .order_by("fee_category", "semester_id", "id")
    )

    return success_response(
        {
            "student": serialize_student(student),
            "one_time_fees": [serialize_one_time_fee(item) for item in one_time_fees],
            "semester_fees": [serialize_semester_fee(item) for item in semester_fees],
            "fee_notes": [serialize_fee_note(item) for item in fee_notes],
        }
    )


def pay_selected_fees(model, request, success_message):
    student = get_logged_in_student(request)
    if not student:
        logout_student(request)
        return error_response("Student not found.", status=404)

    payload = json_body(request)
    fee_ids = payload.get("fee_ids") or payload.get("ids") or []
    if not isinstance(fee_ids, list) or not fee_ids:
        return error_response("At least one fee item must be selected.", status=400)

    queryset = model.objects.filter(pk__in=fee_ids, student=student, payment_status="Unpaid")
    selected = list(queryset)
    if len(selected) != len(set(fee_ids)):
        return error_response("Some selected fees are invalid or already paid.", status=400)

    queryset.update(payment_status="Paid")
    return success_response(
        {
            "paid_fee_ids": [item.pk for item in selected],
            "paid_count": len(selected),
        },
        success_message,
    )


@student_required
@csrf_exempt
@require_http_methods(["POST"])
def pay_one_time_fees_view(request):
    return pay_selected_fees(OneTimeFee, request, "Payment Successful.")


@student_required
@csrf_exempt
@require_http_methods(["POST"])
def pay_semester_fees_view(request):
    return pay_selected_fees(SemesterFee, request, "Payment Successful.")
