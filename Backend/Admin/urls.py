from django.urls import path

from Admin import views


urlpatterns = [
    path("login/", views.admin_login_view),
    path("logout/", views.admin_logout_view),
    path("session/", views.admin_session_view),
    path("dashboard/", views.admin_dashboard_view),
    path("applicants/", views.applicants_view),
    path("applicants/<str:application_no>/", views.applicant_detail_view),
    path("students/", views.students_view),
    path("students/<str:student_id>/", views.student_detail_view),
    path("notices/", views.notices_view),
    path("notices/<int:notice_id>/", views.notice_detail_view),
    path("routines/", views.routines_view),
    path("routines/<int:routine_id>/", views.routine_detail_view),
    path("results/", views.results_view),
    path("results/<int:result_id>/", views.result_detail_view),
    path("one-time-fees/", views.one_time_fees_view),
    path("one-time-fees/<int:fee_id>/", views.one_time_fee_detail_view),
    path("semester-fees/", views.semester_fees_view),
    path("semester-fees/<int:fee_id>/", views.semester_fee_detail_view),
    path("fee-notes/", views.fee_notes_view),
    path("fee-notes/<int:note_id>/", views.fee_note_detail_view),
]
