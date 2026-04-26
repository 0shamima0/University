from django.contrib import admin

from .models import AdminAccount, FeeNote, OneTimeFee, SemesterFee


@admin.register(AdminAccount)
class AdminAccountAdmin(admin.ModelAdmin):
    list_display = ("user_name", "full_name", "email")
    search_fields = ("user_name", "full_name", "email")


@admin.register(OneTimeFee)
class OneTimeFeeAdmin(admin.ModelAdmin):
    list_display = ("student", "department", "session", "fee_type", "amount", "payment_status")
    list_filter = ("department", "payment_status", "fee_type")
    search_fields = ("student__student_id", "student__full_name", "fee_type", "session")


@admin.register(SemesterFee)
class SemesterFeeAdmin(admin.ModelAdmin):
    list_display = ("student", "department", "semester", "fee_type", "amount", "payment_status")
    list_filter = ("department", "semester", "payment_status", "fee_type")
    search_fields = ("student__student_id", "student__full_name", "fee_type")


@admin.register(FeeNote)
class FeeNoteAdmin(admin.ModelAdmin):
    list_display = ("student", "fee_category", "session", "semester", "note")
    list_filter = ("fee_category", "semester")
    search_fields = ("student__student_id", "student__full_name", "note", "session")
