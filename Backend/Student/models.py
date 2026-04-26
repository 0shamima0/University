from django.db import models

from University.common import (
    digits_only,
    ensure_password_hash,
    normalize_session_text,
    validate_adult,
    validate_distinct_contacts,
    validate_session_text,
    validate_six_digit,
    validate_student_code,
    validate_ten_digit,
)


class Student(models.Model):
    student_id = models.CharField(max_length=20, primary_key=True)
    full_name = models.CharField(max_length=120)
    mobile_no = models.CharField(max_length=11, unique=True)
    father_name = models.CharField(max_length=120)
    father_mobile_no = models.CharField(max_length=11)
    mother_name = models.CharField(max_length=120)
    mother_mobile_no = models.CharField(max_length=11)
    email = models.EmailField(unique=True)
    date_of_birth = models.DateField()
    ssc_roll = models.CharField(max_length=6)
    ssc_reg = models.CharField(max_length=10)
    hsc_roll = models.CharField(max_length=6)
    hsc_reg = models.CharField(max_length=10)
    present_address = models.TextField()
    permanent_address = models.TextField()
    department = models.ForeignKey(
        "Home.Department",
        to_field="code",
        db_column="department",
        on_delete=models.PROTECT,
        related_name="students",
    )
    session = models.CharField(max_length=20)
    year = models.CharField(max_length=20)
    semester = models.ForeignKey(
        "Home.Semester",
        to_field="semester_no",
        db_column="semester",
        on_delete=models.PROTECT,
        related_name="students",
    )
    password_hash = models.CharField(max_length=255)
    admission_date = models.DateField()

    class Meta:
        db_table = "students"
        ordering = ["student_id"]

    def clean(self):
        validate_distinct_contacts(
            self,
            {
                "mobile_no": "Student Mobile Number",
                "father_mobile_no": "Father Mobile Number",
                "mother_mobile_no": "Mother Mobile Number",
            },
        )
        validate_adult(self.date_of_birth)
        validate_six_digit(self.ssc_roll, "ssc_roll")
        validate_six_digit(self.hsc_roll, "hsc_roll")
        validate_ten_digit(self.ssc_reg, "ssc_reg")
        validate_ten_digit(self.hsc_reg, "hsc_reg")
        if self.ssc_reg != self.hsc_reg:
            from django.core.exceptions import ValidationError

            raise ValidationError({"hsc_reg": "SSC and HSC registration numbers must match."})
        validate_student_code(self.student_id)
        validate_session_text(self.session)

    def save(self, *args, **kwargs):
        self.mobile_no = digits_only(self.mobile_no)
        self.father_mobile_no = digits_only(self.father_mobile_no)
        self.mother_mobile_no = digits_only(self.mother_mobile_no)
        self.ssc_roll = digits_only(self.ssc_roll)
        self.hsc_roll = digits_only(self.hsc_roll)
        self.ssc_reg = digits_only(self.ssc_reg)
        self.hsc_reg = digits_only(self.hsc_reg)
        self.session = normalize_session_text(self.session)
        self.password_hash = ensure_password_hash(self.password_hash)
        self.full_clean()
        return super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.student_id} - {self.full_name}"
