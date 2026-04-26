from django.urls import path

from Home import views


urlpatterns = [
    path("departments/", views.departments_view),
    path("semesters/", views.semesters_view),
    path("apply/", views.apply_now_view),
    path("notices/", views.notices_view),
    path("notices/<int:notice_id>/", views.notice_detail_view),
    path("routine/", views.routine_view),
    path("results/search/", views.public_result_search_view),
]
