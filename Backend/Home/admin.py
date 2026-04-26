from django.contrib import admin

from .models import Applicant, Department, Notice, Result, ResultItem, Routine, Semester


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ("code", "name")
    search_fields = ("code", "name")


@admin.register(Semester)
class SemesterAdmin(admin.ModelAdmin):
    list_display = ("semester_no", "title")
    search_fields = ("title",)


@admin.register(Applicant)
class ApplicantAdmin(admin.ModelAdmin):
    list_display = ("application_no", "full_name", "email", "mobile_no", "preferred_department", "status", "applied_date")
    list_filter = ("status", "preferred_department", "applied_date")
    search_fields = ("application_no", "full_name", "email", "mobile_no")


@admin.register(Notice)
class NoticeAdmin(admin.ModelAdmin):
    list_display = ("notice_title", "notice_type", "audience", "post_date")
    list_filter = ("notice_type", "post_date")
    search_fields = ("notice_title", "audience", "description")


@admin.register(Routine)
class RoutineAdmin(admin.ModelAdmin):
    list_display = ("department", "semester", "upload_date", "attachment_name")
    list_filter = ("department", "semester", "upload_date")
    search_fields = ("department__code", "department__name", "attachment_name")


class ResultItemInline(admin.TabularInline):
    model = ResultItem
    extra = 0


@admin.register(Result)
class ResultAdmin(admin.ModelAdmin):
    list_display = ("result_id", "student", "department", "semester", "exam", "grade_point_average", "result")
    list_filter = ("department", "semester", "exam", "result")
    search_fields = ("student__student_id", "student_name", "session")
    inlines = [ResultItemInline]


@admin.register(ResultItem)
class ResultItemAdmin(admin.ModelAdmin):
    list_display = ("result", "course_code", "course_title", "credit", "letter_grade", "grade_point", "point_secured")
    list_filter = ("semester", "letter_grade", "exam")
    search_fields = ("result__student__student_id", "course_code", "course_title")
