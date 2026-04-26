from django.urls import path

from Student import views


urlpatterns = [
    path("login/", views.student_login_view),
    path("logout/", views.student_logout_view),
    path("session/", views.student_session_view),
    path("dashboard/", views.student_dashboard_view),
    path("profile/", views.student_profile_view),
    path("results/", views.student_results_view),
    path("routine/", views.student_routine_view),
    path("fees/", views.student_fees_view),
    path("fees/pay-one-time/", views.pay_one_time_fees_view),
    path("fees/pay-semester/", views.pay_semester_fees_view),
]
