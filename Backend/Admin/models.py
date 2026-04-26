from django.core.exceptions import ValidationError
from django.db import models

from University.common import ensure_password_hash, normalize_session_text, validate_session_text


class AdminAccount(models.Model):
    full_name = models.CharField(max_length=120)
    email = models.EmailField(unique=True)
    user_name = models.CharField(max_length=50, unique=True)
    password_hash = models.CharField(max_length=255)

    class Meta:
        db_table = "admin_accounts"
        ordering = ["user_name"]

    def save(self, *args, **kwargs):
        self.password_hash = ensure_password_hash(self.password_hash)
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self):
        return self.user_name


class OneTimeFee(models.Model):
    STATUS_CHOICES = [("Paid", "Paid"), ("Unpaid", "Unpaid")]

    student = models.ForeignKey(
        "Student.Student",
        to_field="student_id",
        db_column="student_id",
        on_delete=models.CASCADE,
        related_name="one_time_fees",
    )
    department = models.ForeignKey(
        "Home.Department",
        to_field="code",
        db_column="department",
        on_delete=models.PROTECT,
        related_name="one_time_fees",
    )
    session = models.CharField(max_length=20)
    fee_type = models.CharField(max_length=100)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="Unpaid")

    class Meta:
        db_table = "one_time_fees"
        ordering = ["student_id", "fee_type"]
        constraints = [
            models.UniqueConstraint(fields=["student", "fee_type"], name="unique_one_time_fee_type")
        ]

    def clean(self):
        validate_session_text(self.session)

    def save(self, *args, **kwargs):
        if self.student_id and not self.department_id:
            self.department = self.student.department
        self.session = normalize_session_text(self.session)
        self.full_clean()
        return super().save(*args, **kwargs)


class SemesterFee(models.Model):
    STATUS_CHOICES = [("Paid", "Paid"), ("Unpaid", "Unpaid")]

    student = models.ForeignKey(
        "Student.Student",
        to_field="student_id",
        db_column="student_id",
        on_delete=models.CASCADE,
        related_name="semester_fees",
    )
    department = models.ForeignKey(
        "Home.Department",
        to_field="code",
        db_column="department",
        on_delete=models.PROTECT,
        related_name="semester_fees",
    )
    semester = models.ForeignKey(
        "Home.Semester",
        to_field="semester_no",
        db_column="semester",
        on_delete=models.PROTECT,
        related_name="semester_fees",
    )
    fee_type = models.CharField(max_length=100)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="Unpaid")

    class Meta:
        db_table = "semester_fees"
        ordering = ["student_id", "semester_id", "fee_type"]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "semester", "fee_type"],
                name="unique_semester_fee_type",
            )
        ]

    def save(self, *args, **kwargs):
        if self.student_id and not self.department_id:
            self.department = self.student.department
        self.full_clean()
        return super().save(*args, **kwargs)


class FeeNote(models.Model):
    CATEGORY_CHOICES = [("One Time", "One Time"), ("Semester", "Semester")]

    student = models.ForeignKey(
        "Student.Student",
        to_field="student_id",
        db_column="student_id",
        on_delete=models.CASCADE,
        related_name="fee_notes",
    )
    fee_category = models.CharField(max_length=20, choices=CATEGORY_CHOICES)
    session = models.CharField(max_length=20, blank=True)
    semester = models.ForeignKey(
        "Home.Semester",
        to_field="semester_no",
        db_column="semester",
        on_delete=models.PROTECT,
        related_name="fee_notes",
        null=True,
        blank=True,
    )
    note = models.TextField()

    class Meta:
        db_table = "fee_notes"
        ordering = ["student_id", "fee_category", "id"]
        constraints = [
            models.UniqueConstraint(
                fields=["student", "fee_category", "session", "semester"],
                name="unique_fee_note_scope",
            )
        ]

    def clean(self):
        if self.fee_category == "One Time":
            if not self.session:
                raise ValidationError({"session": "Session is required for one-time fee note."})
            validate_session_text(self.session)
            if self.semester_id:
                raise ValidationError({"semester": "Semester must stay empty for one-time fee note."})
        if self.fee_category == "Semester" and not self.semester_id:
            raise ValidationError({"semester": "Semester is required for semester fee note."})

        qs = FeeNote.objects.filter(
            student=self.student,
            fee_category=self.fee_category,
            session=self.session,
            semester=self.semester,
        )
        if self.pk:
            qs = qs.exclude(pk=self.pk)
        if qs.exists():
            raise ValidationError({"note": "A note already exists for this fee scope."})

    def save(self, *args, **kwargs):
        if self.session:
            self.session = normalize_session_text(self.session)
        self.full_clean()
        return super().save(*args, **kwargs)
