from decimal import Decimal

from django.core.exceptions import ValidationError
from django.db import models, transaction

from University.common import (
    digits_only,
    normalize_session_text,
    validate_distinct_contacts,
    validate_session_text,
    validate_six_digit,
    validate_ten_digit,
)


class Department(models.Model):
    code = models.CharField(max_length=20, primary_key=True)
    name = models.CharField(max_length=100, unique=True)

    class Meta:
        db_table = "departments"
        ordering = ["code"]

    def __str__(self):
        return f"{self.code} - {self.name}"


class Semester(models.Model):
    semester_no = models.PositiveSmallIntegerField(primary_key=True)
    title = models.CharField(max_length=50, unique=True)

    class Meta:
        db_table = "semesters"
        ordering = ["semester_no"]

    def __str__(self):
        return self.title


class Applicant(models.Model):
    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Reviewed", "Reviewed"),
        ("Accepted", "Accepted"),
        ("Rejected", "Rejected"),
    ]

    application_no = models.CharField(max_length=6, primary_key=True, editable=False)
    full_name = models.CharField(max_length=120)
    father_name = models.CharField(max_length=120)
    mother_name = models.CharField(max_length=120)
    nationality = models.CharField(max_length=50)
    religion = models.CharField(max_length=50)
    email = models.EmailField(unique=True)
    mobile_no = models.CharField(max_length=11, unique=True)
    father_mobile_no = models.CharField(max_length=11)
    mother_mobile_no = models.CharField(max_length=11)
    present_address = models.TextField()
    permanent_address = models.TextField()
    ssc_roll = models.CharField(max_length=6)
    ssc_reg = models.CharField(max_length=10)
    ssc_result = models.CharField(max_length=10)
    hsc_roll = models.CharField(max_length=6)
    hsc_reg = models.CharField(max_length=10)
    hsc_result = models.CharField(max_length=10)
    preferred_department = models.ForeignKey(
        Department,
        to_field="code",
        db_column="preferred_department",
        on_delete=models.PROTECT,
        related_name="applicants",
    )
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending")
    applied_date = models.DateField()

    class Meta:
        db_table = "applicants"
        ordering = ["-applied_date", "application_no"]

    def clean(self):
        validate_distinct_contacts(
            self,
            {
                "mobile_no": "Applicant Mobile Number",
                "father_mobile_no": "Father Mobile Number",
                "mother_mobile_no": "Mother Mobile Number",
            },
        )
        validate_six_digit(self.ssc_roll, "ssc_roll")
        validate_six_digit(self.hsc_roll, "hsc_roll")
        validate_ten_digit(self.ssc_reg, "ssc_reg")
        validate_ten_digit(self.hsc_reg, "hsc_reg")
        if self.ssc_reg != self.hsc_reg:
            raise ValidationError({"hsc_reg": "SSC and HSC registration numbers must match."})

    def save(self, *args, **kwargs):
        self.mobile_no = digits_only(self.mobile_no)
        self.father_mobile_no = digits_only(self.father_mobile_no)
        self.mother_mobile_no = digits_only(self.mother_mobile_no)
        self.ssc_roll = digits_only(self.ssc_roll)
        self.hsc_roll = digits_only(self.hsc_roll)
        self.ssc_reg = digits_only(self.ssc_reg)
        self.hsc_reg = digits_only(self.hsc_reg)
        if not self.application_no:
            with transaction.atomic():
                last_no = Applicant.objects.select_for_update().order_by("-application_no").values_list(
                    "application_no", flat=True
                ).first()
                next_number = int(last_no or "000000") + 1
                self.application_no = f"{next_number:06d}"

        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.application_no} - {self.full_name}"


class Notice(models.Model):
    notice_title = models.CharField(max_length=255)
    notice_type = models.CharField(max_length=50)
    audience = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    post_date = models.DateField()
    attachment_url = models.TextField(blank=True)
    attachment_name = models.CharField(max_length=255, blank=True)
    attachment_type = models.CharField(max_length=50, blank=True)

    class Meta:
        db_table = "notices"
        ordering = ["-post_date", "-id"]

    def __str__(self):
        return self.notice_title


class Routine(models.Model):
    department = models.ForeignKey(
        Department,
        to_field="code",
        db_column="department",
        on_delete=models.PROTECT,
        related_name="routines",
    )
    semester = models.ForeignKey(
        Semester,
        to_field="semester_no",
        db_column="semester",
        on_delete=models.PROTECT,
        related_name="routines",
    )
    upload_date = models.DateField()
    attachment_url = models.TextField()
    attachment_name = models.CharField(max_length=255)
    attachment_type = models.CharField(max_length=50)

    class Meta:
        db_table = "routine"
        ordering = ["-upload_date", "department_id", "semester_id"]
        constraints = [
            models.UniqueConstraint(
                fields=["department", "semester", "upload_date", "attachment_name"],
                name="unique_routine_upload",
            )
        ]

    def __str__(self):
        return f"{self.department_id} - {self.semester.title}"


class Result(models.Model):
    EXAM_CHOICES = [
        ("Mid Term", "Mid Term"),
        ("Semester Final", "Semester Final"),
    ]

    result_id = models.BigAutoField(primary_key=True)
    student_name = models.CharField(max_length=120)
    student = models.ForeignKey(
        "Student.Student",
        to_field="student_id",
        db_column="student_id",
        on_delete=models.CASCADE,
        related_name="results",
    )
    session = models.CharField(max_length=20)
    department = models.ForeignKey(
        Department,
        to_field="code",
        db_column="department",
        on_delete=models.PROTECT,
        related_name="results",
    )
    semester = models.ForeignKey(
        Semester,
        to_field="semester_no",
        db_column="semester",
        on_delete=models.PROTECT,
        related_name="results",
    )
    exam = models.CharField(max_length=20, choices=EXAM_CHOICES)
    total_credit_offered = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal("0.00"))
    total_credit_earned = models.DecimalField(max_digits=8, decimal_places=2, default=Decimal("0.00"))
    total_point_secured = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal("0.00"))
    grade_point_average = models.DecimalField(max_digits=4, decimal_places=2, default=Decimal("0.00"))
    result = models.CharField(max_length=20, default="Pending")

    class Meta:
        db_table = "results"
        ordering = ["student_id", "semester_id", "exam"]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "session", "semester", "exam"],
                name="unique_student_semester_exam_result",
            )
        ]

    def clean(self):
        validate_session_text(self.session)

    def save(self, *args, **kwargs):
        if self.student_id:
            self.student_name = self.student.full_name
            self.department = self.department or self.student.department
        self.session = normalize_session_text(self.session)
        self.full_clean()
        return super().save(*args, **kwargs)

    def refresh_summary(self, save=True):
        items = list(self.items.all())
        total_credit = sum(Decimal(str(item.credit)) for item in items)
        total_points = sum(Decimal(str(item.point_secured)) for item in items)
        total_earned = total_credit
        has_fail = any(item.letter_grade == "F" for item in items)

        self.total_credit_offered = total_credit.quantize(Decimal("0.01"))
        self.total_credit_earned = total_earned.quantize(Decimal("0.01"))
        self.total_point_secured = total_points.quantize(Decimal("0.01"))
        self.grade_point_average = (
            (total_points / total_earned).quantize(Decimal("0.01"))
            if total_earned
            else Decimal("0.00")
        )
        self.result = "Failed" if has_fail else "Passed"
        if save:
            Result.objects.filter(pk=self.pk).update(
                total_credit_offered=self.total_credit_offered,
                total_credit_earned=self.total_credit_earned,
                total_point_secured=self.total_point_secured,
                grade_point_average=self.grade_point_average,
                result=self.result,
            )

    def __str__(self):
        return f"{self.student_id} - {self.exam}"


class ResultItem(models.Model):
    result = models.ForeignKey(
        Result,
        to_field="result_id",
        db_column="result_id",
        on_delete=models.CASCADE,
        related_name="items",
    )
    student = models.ForeignKey(
        "Student.Student",
        to_field="student_id",
        db_column="student_id",
        on_delete=models.CASCADE,
        related_name="result_items",
    )
    semester = models.ForeignKey(
        Semester,
        to_field="semester_no",
        db_column="semester",
        on_delete=models.PROTECT,
        related_name="result_items",
    )
    exam = models.CharField(max_length=20)
    course_code = models.CharField(max_length=30)
    course_title = models.CharField(max_length=255)
    credit = models.DecimalField(max_digits=4, decimal_places=2)
    letter_grade = models.CharField(max_length=5)
    grade_point = models.DecimalField(max_digits=4, decimal_places=2)
    point_secured = models.DecimalField(max_digits=6, decimal_places=2)

    class Meta:
        db_table = "result_items"
        ordering = ["result_id", "course_code"]
        constraints = [
            models.UniqueConstraint(fields=["result", "course_code"], name="unique_result_course_code"),
            models.UniqueConstraint(fields=["result", "course_title"], name="unique_result_course_title"),
        ]

    def clean(self):
        if self.result_id:
            if self.student_id and self.student_id != self.result.student_id:
                raise ValidationError({"student_id": "Student must match the selected result."})
            if self.semester_id and self.semester_id != self.result.semester_id:
                raise ValidationError({"semester": "Semester must match the selected result."})
            if self.exam and self.exam != self.result.exam:
                raise ValidationError({"exam": "Exam must match the selected result."})

    def save(self, *args, **kwargs):
        if self.result_id:
            self.student = self.result.student
            self.semester = self.result.semester
            self.exam = self.result.exam
        self.full_clean()
        response = super().save(*args, **kwargs)
        self.result.refresh_summary()
        return response

    def delete(self, *args, **kwargs):
        parent = self.result
        response = super().delete(*args, **kwargs)
        parent.refresh_summary()
        return response

    def __str__(self):
        return f"{self.result_id} - {self.course_code}"
