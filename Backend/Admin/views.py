from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import IntegrityError
from django.db.models import Prefetch, Q
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from Admin.models import AdminAccount, FeeNote, OneTimeFee, SemesterFee
from Home.models import Applicant, Department, Notice, Result, ResultItem, Routine, Semester
from Student.models import Student
from University.common import (
    admin_required,
    error_response,
    get_field_errors,
    json_body,
    login_admin,
    normalize_decimal,
    logout_admin,
    success_response,
    sync_student_running_semester,
    sync_students_running_semesters,
    verify_password,
)
from University.payloads import (
    serialize_applicant,
    serialize_fee_note,
    serialize_notice,
    serialize_one_time_fee,
    serialize_result,
    serialize_routine,
    serialize_semester_fee,
    serialize_student,
)


GRADE_POINTS = {
    "A+": Decimal("4.00"),
    "A": Decimal("3.75"),
    "A-": Decimal("3.50"),
    "B+": Decimal("3.25"),
    "B": Decimal("3.00"),
    "B-": Decimal("2.75"),
    "C+": Decimal("2.50"),
    "C": Decimal("2.25"),
    "C-": Decimal("2.00"),
    "D": Decimal("1.75"),
    "F": Decimal("0.00"),
}


def get_department(value, field_name="department"):
    if value in ("", None):
        raise ValidationError({field_name: "Department is required."})
    try:
        return Department.objects.get(Q(code=value) | Q(name=value))
    except Department.DoesNotExist as exc:
        raise ValidationError({field_name: "Department not found."}) from exc


def get_semester(value, field_name="semester"):
    if value in ("", None):
        raise ValidationError({field_name: "Semester is required."})
    try:
        return Semester.objects.get(Q(semester_no=value) | Q(title=value))
    except Semester.DoesNotExist as exc:
        raise ValidationError({field_name: "Semester not found."}) from exc


def prepare_student_payload(payload):
    payload = payload.copy()
    payload["department"] = get_department(payload.get("department"))
    payload["semester"] = get_semester(payload.get("semester"))
    if "password" in payload:
        payload["password_hash"] = payload.pop("password")
    return payload


def prepare_notice_payload(payload):
    return payload.copy()


def prepare_routine_payload(payload):
    payload = payload.copy()
    payload["department"] = get_department(payload.get("department"))
    payload["semester"] = get_semester(payload.get("semester"))
    return payload


def prepare_one_time_fee_payload(payload):
    payload = payload.copy()
    payload["student"] = Student.objects.get(student_id=payload.pop("student_id"))
    payload["department"] = get_department(payload.get("department"))
    return payload


def prepare_semester_fee_payload(payload):
    payload = payload.copy()
    payload["student"] = Student.objects.get(student_id=payload.pop("student_id"))
    payload["department"] = get_department(payload.get("department"))
    payload["semester"] = get_semester(payload.get("semester"))
    return payload


def prepare_fee_note_payload(payload):
    payload = payload.copy()
    payload["student"] = Student.objects.get(student_id=payload.pop("student_id"))
    semester_value = payload.get("semester")
    payload["semester"] = get_semester(semester_value) if semester_value not in ("", None) else None
    return payload


def save_result_payload(payload, instance=None):
    payload = payload.copy()
    items = payload.pop("items", [])
    student = Student.objects.get(student_id=payload.pop("student_id"))
    department = get_department(payload.pop("department"))
    semester = get_semester(payload.pop("semester"))

    for key in [
        "total_credit_offered",
        "total_credit_earned",
        "total_point_secured",
        "grade_point_average",
    ]:
        if key in payload and payload[key] not in ("", None):
            payload[key] = normalize_decimal(payload[key])

    payload["student"] = student
    payload["department"] = department
    payload["semester"] = semester
    payload["student_name"] = student.full_name

    result = instance or Result()
    for key, value in payload.items():
        setattr(result, key, value)
    result.save()

    if instance:
        instance.items.all().delete()

    for item in items:
        letter_grade = item.get("letter_grade")
        grade_point = normalize_decimal(item.get("grade_point") or GRADE_POINTS.get(letter_grade, Decimal("0.00")))
        credit = normalize_decimal(item.get("credit") or "0")
        point_secured = (credit * grade_point).quantize(Decimal("0.01"))
        ResultItem.objects.create(
            result=result,
            student=student,
            semester=semester,
            exam=result.exam,
            course_code=item.get("course_code", "").strip(),
            course_title=item.get("course_title", "").strip(),
            credit=credit,
            letter_grade=letter_grade,
            grade_point=grade_point,
            point_secured=point_secured,
        )

    result.refresh_summary()
    result.refresh_from_db()
    if result.exam == "Semester Final":
        sync_student_running_semester(student)
    return result


@csrf_exempt
@require_http_methods(["POST"])
def admin_login_view(request):
    try:
        payload = json_body(request)
        identifier = (payload.get("identifier") or "").strip()
        password = payload.get("password") or ""
        if not identifier or not password:
            return error_response("Identifier and password are required.", status=400)

        admin_account = AdminAccount.objects.filter(Q(user_name=identifier) | Q(email=identifier)).first()
        if not admin_account or not verify_password(password, admin_account.password_hash):
            return error_response("Invalid admin credentials.", status=401)

        login_admin(request, admin_account)
        return success_response(
            {
                "role": "admin",
                "admin": {
                    "id": admin_account.id,
                    "full_name": admin_account.full_name,
                    "email": admin_account.email,
                    "user_name": admin_account.user_name,
                },
            },
            "Admin login successful.",
        )
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)


@csrf_exempt
@require_http_methods(["POST"])
def admin_logout_view(request):
    logout_admin(request)
    return success_response(message="Admin logged out successfully.")


@require_http_methods(["GET"])
def admin_session_view(request):
    if not request.session.get("admin_id"):
        return error_response("No active admin session.", status=401)
    try:
        admin_account = AdminAccount.objects.get(pk=request.session["admin_id"])
    except AdminAccount.DoesNotExist:
        logout_admin(request)
        return error_response("No active admin session.", status=401)

    return success_response(
        {
            "role": "admin",
            "admin": {
                "id": admin_account.id,
                "full_name": admin_account.full_name,
                "email": admin_account.email,
                "user_name": admin_account.user_name,
            },
        }
    )


@admin_required
@require_http_methods(["GET"])
def admin_dashboard_view(request):
    return success_response(
        {
            "total_students": Student.objects.count(),
            "total_applicants": Applicant.objects.count(),
            "active_notices": Notice.objects.count(),
            "total_departments": Department.objects.count(),
            "published_results": Result.objects.count(),
        }
    )


@admin_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def applicants_view(request):
    if request.method == "GET":
        queryset = Applicant.objects.select_related("preferred_department")
        status_value = request.GET.get("status")
        search = request.GET.get("search")
        if status_value:
            queryset = queryset.filter(status=status_value)
        if search:
            queryset = queryset.filter(
                Q(full_name__icontains=search)
                | Q(application_no__icontains=search)
                | Q(email__icontains=search)
            )
        return success_response([serialize_applicant(item) for item in queryset])

    try:
        payload = json_body(request)
        payload["preferred_department"] = get_department(payload.get("preferred_department"), "preferred_department")
        applicant = Applicant.objects.create(**payload)
        return success_response(serialize_applicant(applicant), "Applicant created successfully.", 201)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate applicant data detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "PATCH", "DELETE"])
def applicant_detail_view(request, application_no):
    try:
        applicant = Applicant.objects.select_related("preferred_department").get(pk=application_no)
    except Applicant.DoesNotExist:
        return error_response("Applicant not found.", status=404)

    if request.method == "GET":
        return success_response(serialize_applicant(applicant))

    if request.method == "DELETE":
        applicant.delete()
        return success_response(message="Applicant deleted successfully.")

    try:
        payload = json_body(request)
        if "preferred_department" in payload:
            payload["preferred_department"] = get_department(payload.get("preferred_department"), "preferred_department")
        for key, value in payload.items():
            setattr(applicant, key, value)
        applicant.save()
        return success_response(serialize_applicant(applicant), "Applicant updated successfully.")
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate applicant data detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def students_view(request):
    if request.method == "GET":
        sync_students_running_semesters()
        queryset = Student.objects.select_related("department", "semester")
        department = request.GET.get("department")
        semester = request.GET.get("semester")
        search = request.GET.get("search")
        if department:
            queryset = queryset.filter(department_id=department)
        if semester:
            queryset = queryset.filter(Q(semester_id=semester) | Q(semester__title=semester))
        if search:
            queryset = queryset.filter(
                Q(full_name__icontains=search)
                | Q(student_id__icontains=search)
                | Q(email__icontains=search)
            )
        return success_response([serialize_student(item) for item in queryset])

    try:
        student = Student.objects.create(**prepare_student_payload(json_body(request)))
        return success_response(serialize_student(student), "Student created successfully.", 201)
    except Student.DoesNotExist:
        return error_response("Selected student does not exist.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate student data detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "PATCH", "DELETE"])
def student_detail_view(request, student_id):
    try:
        student = Student.objects.select_related("department", "semester").get(pk=student_id)
    except Student.DoesNotExist:
        return error_response("Student not found.", status=404)

    if request.method == "GET":
        sync_student_running_semester(student)
        student.refresh_from_db()
        return success_response(serialize_student(student))

    if request.method == "DELETE":
        student.delete()
        return success_response(message="Student deleted successfully.")

    try:
        payload = prepare_student_payload(json_body(request))
        for key, value in payload.items():
            setattr(student, key, value)
        student.save()
        return success_response(serialize_student(student), "Student updated successfully.")
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate student data detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def notices_view(request):
    if request.method == "GET":
        return success_response([serialize_notice(item) for item in Notice.objects.all()])

    try:
        notice = Notice.objects.create(**prepare_notice_payload(json_body(request)))
        return success_response(serialize_notice(notice), "Notice created successfully.", 201)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "PATCH", "DELETE"])
def notice_detail_view(request, notice_id):
    try:
        notice = Notice.objects.get(pk=notice_id)
    except Notice.DoesNotExist:
        return error_response("Notice not found.", status=404)

    if request.method == "GET":
        return success_response(serialize_notice(notice))
    if request.method == "DELETE":
        notice.delete()
        return success_response(message="Notice deleted successfully.")

    try:
        payload = prepare_notice_payload(json_body(request))
        for key, value in payload.items():
            setattr(notice, key, value)
        notice.save()
        return success_response(serialize_notice(notice), "Notice updated successfully.")
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def routines_view(request):
    if request.method == "GET":
        queryset = Routine.objects.select_related("department", "semester")
        department = request.GET.get("department")
        if department:
            queryset = queryset.filter(department_id=department)
        return success_response([serialize_routine(item) for item in queryset])

    try:
        routine = Routine.objects.create(**prepare_routine_payload(json_body(request)))
        return success_response(serialize_routine(routine), "Routine created successfully.", 201)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate routine detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "PATCH", "DELETE"])
def routine_detail_view(request, routine_id):
    try:
        routine = Routine.objects.select_related("department", "semester").get(pk=routine_id)
    except Routine.DoesNotExist:
        return error_response("Routine not found.", status=404)

    if request.method == "GET":
        return success_response(serialize_routine(routine))
    if request.method == "DELETE":
        routine.delete()
        return success_response(message="Routine deleted successfully.")

    try:
        payload = prepare_routine_payload(json_body(request))
        for key, value in payload.items():
            setattr(routine, key, value)
        routine.save()
        return success_response(serialize_routine(routine), "Routine updated successfully.")
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate routine detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def results_view(request):
    if request.method == "GET":
        queryset = (
            Result.objects.select_related("student", "department", "semester")
            .prefetch_related(Prefetch("items", queryset=ResultItem.objects.select_related("semester")))
            .order_by("student_id", "semester_id", "exam")
        )
        student_id = request.GET.get("student_id")
        department = request.GET.get("department")
        semester = request.GET.get("semester")
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        if department:
            queryset = queryset.filter(department_id=department)
        if semester:
            queryset = queryset.filter(Q(semester_id=semester) | Q(semester__title=semester))
        return success_response([serialize_result(item) for item in queryset])

    try:
        result = save_result_payload(json_body(request))
        return success_response(serialize_result(result), "Result created successfully.", 201)
    except (Student.DoesNotExist, Department.DoesNotExist, Semester.DoesNotExist):
        return error_response("Referenced data not found.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("This Result All Ready Exists.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "PATCH", "DELETE"])
def result_detail_view(request, result_id):
    try:
        result = (
            Result.objects.select_related("student", "department", "semester")
            .prefetch_related(Prefetch("items", queryset=ResultItem.objects.select_related("semester")))
            .get(pk=result_id)
        )
    except Result.DoesNotExist:
        return error_response("Result not found.", status=404)

    if request.method == "GET":
        return success_response(serialize_result(result))
    if request.method == "DELETE":
        result.delete()
        return success_response(message="Result deleted successfully.")

    try:
        updated = save_result_payload(json_body(request), instance=result)
        return success_response(serialize_result(updated), "Result updated successfully.")
    except (Student.DoesNotExist, Department.DoesNotExist, Semester.DoesNotExist):
        return error_response("Referenced data not found.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("This Result All Ready Exists.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def one_time_fees_view(request):
    if request.method == "GET":
        queryset = OneTimeFee.objects.select_related("student", "department")
        student_id = request.GET.get("student_id")
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        return success_response([serialize_one_time_fee(item) for item in queryset])

    try:
        fee = OneTimeFee.objects.create(**prepare_one_time_fee_payload(json_body(request)))
        return success_response(serialize_one_time_fee(fee), "One-time fee saved successfully.", 201)
    except (Student.DoesNotExist, Department.DoesNotExist):
        return error_response("Referenced data not found.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate one-time fee detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["PATCH", "DELETE"])
def one_time_fee_detail_view(request, fee_id):
    try:
        fee = OneTimeFee.objects.select_related("student", "department").get(pk=fee_id)
    except OneTimeFee.DoesNotExist:
        return error_response("One-time fee not found.", status=404)

    if request.method == "DELETE":
        fee.delete()
        return success_response(message="One-time fee deleted successfully.")

    try:
        payload = prepare_one_time_fee_payload(json_body(request))
        for key, value in payload.items():
            setattr(fee, key, value)
        fee.save()
        return success_response(serialize_one_time_fee(fee), "One-time fee updated successfully.")
    except (Student.DoesNotExist, Department.DoesNotExist):
        return error_response("Referenced data not found.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def semester_fees_view(request):
    if request.method == "GET":
        queryset = SemesterFee.objects.select_related("student", "department", "semester")
        student_id = request.GET.get("student_id")
        semester = request.GET.get("semester")
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        if semester:
            queryset = queryset.filter(Q(semester_id=semester) | Q(semester__title=semester))
        return success_response([serialize_semester_fee(item) for item in queryset])

    try:
        fee = SemesterFee.objects.create(**prepare_semester_fee_payload(json_body(request)))
        return success_response(serialize_semester_fee(fee), "Semester fee saved successfully.", 201)
    except (Student.DoesNotExist, Department.DoesNotExist, Semester.DoesNotExist):
        return error_response("Referenced data not found.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate semester fee detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["PATCH", "DELETE"])
def semester_fee_detail_view(request, fee_id):
    try:
        fee = SemesterFee.objects.select_related("student", "department", "semester").get(pk=fee_id)
    except SemesterFee.DoesNotExist:
        return error_response("Semester fee not found.", status=404)

    if request.method == "DELETE":
        fee.delete()
        return success_response(message="Semester fee deleted successfully.")

    try:
        payload = prepare_semester_fee_payload(json_body(request))
        for key, value in payload.items():
            setattr(fee, key, value)
        fee.save()
        return success_response(serialize_semester_fee(fee), "Semester fee updated successfully.")
    except (Student.DoesNotExist, Department.DoesNotExist, Semester.DoesNotExist):
        return error_response("Referenced data not found.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)


@admin_required
@csrf_exempt
@require_http_methods(["GET", "POST"])
def fee_notes_view(request):
    if request.method == "GET":
        queryset = FeeNote.objects.select_related("student", "semester")
        student_id = request.GET.get("student_id")
        if student_id:
            queryset = queryset.filter(student_id=student_id)
        return success_response([serialize_fee_note(item) for item in queryset])

    try:
        note = FeeNote.objects.create(**prepare_fee_note_payload(json_body(request)))
        return success_response(serialize_fee_note(note), "Fee note saved successfully.", 201)
    except (Student.DoesNotExist, Semester.DoesNotExist):
        return error_response("Referenced data not found.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
    except IntegrityError as exc:
        return error_response("Duplicate fee note detected.", {"database": [str(exc)]}, 400)


@admin_required
@csrf_exempt
@require_http_methods(["PATCH", "DELETE"])
def fee_note_detail_view(request, note_id):
    try:
        note = FeeNote.objects.select_related("student", "semester").get(pk=note_id)
    except FeeNote.DoesNotExist:
        return error_response("Fee note not found.", status=404)

    if request.method == "DELETE":
        note.delete()
        return success_response(message="Fee note deleted successfully.")

    try:
        payload = prepare_fee_note_payload(json_body(request))
        for key, value in payload.items():
            setattr(note, key, value)
        note.save()
        return success_response(serialize_fee_note(note), "Fee note updated successfully.")
    except (Student.DoesNotExist, Semester.DoesNotExist):
        return error_response("Referenced data not found.", status=404)
    except ValidationError as exc:
        return error_response("Validation failed.", get_field_errors(exc), 400)
