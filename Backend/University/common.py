import json
import re
from datetime import date
from decimal import Decimal, ROUND_HALF_UP
from functools import wraps

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.exceptions import ValidationError
from django.http import JsonResponse


MOBILE_REGEX = re.compile(r"^\d{11}$")
SIX_DIGIT_REGEX = re.compile(r"^\d{6}$")
TEN_DIGIT_REGEX = re.compile(r"^\d{10}$")
STUDENT_ID_REGEX = re.compile(r"^CIET\d{7}$")
SESSION_REGEX = re.compile(r"^\(?\s*(\d{4})\s*-\s*(\d{4})\s*\)?$")


def digits_only(value):
    return re.sub(r"\D", "", value or "")


def json_body(request):
    if not request.body:
        return {}
    try:
        return json.loads(request.body.decode("utf-8"))
    except json.JSONDecodeError as exc:
        raise ValidationError({"body": f"Invalid JSON body: {exc}"})


def success_response(data=None, message="Success", status=200):
    payload = {"success": True, "message": message}
    if data is not None:
        payload["data"] = data
    return JsonResponse(payload, status=status)


def error_response(message="Request failed", errors=None, status=400):
    payload = {"success": False, "message": message}
    if errors is not None:
        payload["errors"] = errors
    return JsonResponse(payload, status=status)


def normalize_decimal(value, places="0.01"):
    return Decimal(str(value)).quantize(Decimal(places), rounding=ROUND_HALF_UP)


def validate_mobile(value, field_name="mobile_no"):
    normalized = digits_only(value)
    if not MOBILE_REGEX.fullmatch(normalized):
        raise ValidationError({field_name: "Mobile number must be exactly 11 digits."})


def validate_six_digit(value, field_name):
    normalized = digits_only(value)
    if not SIX_DIGIT_REGEX.fullmatch(normalized):
        raise ValidationError({field_name: "This field must be exactly 6 digits."})


def validate_ten_digit(value, field_name):
    normalized = digits_only(value)
    if not TEN_DIGIT_REGEX.fullmatch(normalized):
        raise ValidationError({field_name: "This field must be exactly 10 digits."})


def validate_student_code(value):
    if not STUDENT_ID_REGEX.fullmatch(value or ""):
        raise ValidationError({"student_id": "Student ID must follow CIET2023001 format."})


def validate_session_text(value, field_name="session"):
    match = SESSION_REGEX.fullmatch(value or "")
    if not match:
        raise ValidationError({field_name: "Session must follow (YYYY - YYYY) format."})

    start_year = int(match.group(1))
    end_year = int(match.group(2))
    if start_year < 2000 or start_year > 4040 or end_year != start_year + 1:
        raise ValidationError({field_name: "Session year range is invalid."})


def normalize_session_text(value):
    match = SESSION_REGEX.fullmatch(value or "")
    if not match:
        return value
    start_year = int(match.group(1))
    end_year = int(match.group(2))
    return f"({start_year} - {end_year})"


def validate_adult(date_of_birth):
    if not date_of_birth:
        raise ValidationError({"date_of_birth": "Date of birth is required."})

    today = date.today()
    age = today.year - date_of_birth.year - (
        (today.month, today.day) < (date_of_birth.month, date_of_birth.day)
    )
    if age < 18:
        raise ValidationError({"date_of_birth": "Age must be at least 18 years."})


def validate_distinct_contacts(data, mapping):
    values = {}
    for key, label in mapping.items():
        raw_value = getattr(data, key, "") or ""
        normalized = raw_value.strip()
        if normalized:
            if normalized in values:
                raise ValidationError({
                    key: f"{label} cannot be the same as {values[normalized]}."
                })
            values[normalized] = label


def ensure_password_hash(raw_value):
    value = raw_value or ""
    if not value:
        return value
    if value.startswith(("pbkdf2_", "argon2$", "bcrypt$", "scrypt$")):
        return value
    return make_password(value)


def login_admin(request, admin_account):
    request.session.cycle_key()
    request.session["last_role"] = "admin"
    request.session["admin_id"] = admin_account.id
    request.session.set_expiry(settings.SESSION_COOKIE_AGE)
    request.session.modified = True


def login_student(request, student):
    request.session.cycle_key()
    request.session["last_role"] = "student"
    request.session["student_id"] = student.student_id
    request.session.set_expiry(settings.SESSION_COOKIE_AGE)
    request.session.modified = True


def logout_user(request):
    request.session.flush()


def logout_admin(request):
    request.session.pop("admin_id", None)
    request.session.modified = True


def logout_student(request):
    request.session.pop("student_id", None)
    request.session.modified = True


def admin_required(view_func):
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.session.get("admin_id"):
            return error_response("Admin login required.", status=401)
        return view_func(request, *args, **kwargs)

    return wrapper


def student_required(view_func):
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.session.get("student_id"):
            return error_response("Student login required.", status=401)
        return view_func(request, *args, **kwargs)

    return wrapper


def get_field_errors(exc):
    if hasattr(exc, "message_dict"):
        return exc.message_dict
    if hasattr(exc, "messages"):
        return {"non_field_errors": exc.messages}
    return {"non_field_errors": [str(exc)]}


def verify_password(raw_password, hashed_password):
    return check_password(raw_password, hashed_password or "")


def get_target_running_semester(student):
    latest_final = student.results.filter(exam="Semester Final").order_by("-semester_id").first()
    if not latest_final:
        return student.semester

    from Home.models import Semester

    next_semester = Semester.objects.filter(semester_no__gt=latest_final.semester_id).order_by("semester_no").first()
    return next_semester or latest_final.semester


def sync_student_running_semester(student):
    target_semester = get_target_running_semester(student)
    if not target_semester or student.semester_id == target_semester.semester_no:
        return False

    student.semester = target_semester
    student.save(update_fields=["semester"])
    return True


def sync_students_running_semesters(queryset=None):
    from Student.models import Student

    students = queryset if queryset is not None else Student.objects.select_related("semester").all()
    for student in students:
        sync_student_running_semester(student)
