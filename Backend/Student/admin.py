from django.contrib import admin

from .models import Student


@admin.register(Student)
class StudentAdmin(admin.ModelAdmin):
    list_display = ("student_id", "full_name", "email", "mobile_no", "department", "session", "semester")
    list_filter = ("department", "semester", "session", "year")
    search_fields = ("student_id", "full_name", "email", "mobile_no")
