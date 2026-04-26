def serialize_date_value(value):
    if value is None:
        return ""
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return str(value)


def serialize_department(department):
    return {
        "code": department.code,
        "name": department.name,
    }


def serialize_semester(semester):
    return {
        "semester_no": semester.semester_no,
        "title": semester.title,
    }


def serialize_applicant(applicant):
    return {
        "application_no": applicant.application_no,
        "full_name": applicant.full_name,
        "father_name": applicant.father_name,
        "mother_name": applicant.mother_name,
        "nationality": applicant.nationality,
        "religion": applicant.religion,
        "email": applicant.email,
        "mobile_no": applicant.mobile_no,
        "father_mobile_no": applicant.father_mobile_no,
        "mother_mobile_no": applicant.mother_mobile_no,
        "present_address": applicant.present_address,
        "permanent_address": applicant.permanent_address,
        "ssc_roll": applicant.ssc_roll,
        "ssc_reg": applicant.ssc_reg,
        "ssc_result": applicant.ssc_result,
        "hsc_roll": applicant.hsc_roll,
        "hsc_reg": applicant.hsc_reg,
        "hsc_result": applicant.hsc_result,
        "preferred_department": applicant.preferred_department_id,
        "status": applicant.status,
        "applied_date": serialize_date_value(applicant.applied_date),
    }


def serialize_notice(notice):
    return {
        "id": notice.id,
        "notice_title": notice.notice_title,
        "notice_type": notice.notice_type,
        "audience": notice.audience,
        "description": notice.description,
        "post_date": serialize_date_value(notice.post_date),
        "attachment_url": notice.attachment_url,
        "attachment_name": notice.attachment_name,
        "attachment_type": notice.attachment_type,
    }


def serialize_routine(routine):
    return {
        "id": routine.id,
        "department": routine.department_id,
        "semester": routine.semester_id,
        "semester_title": routine.semester.title,
        "upload_date": serialize_date_value(routine.upload_date),
        "attachment_url": routine.attachment_url,
        "attachment_name": routine.attachment_name,
        "attachment_type": routine.attachment_type,
    }


def serialize_student(student):
    return {
        "student_id": student.student_id,
        "full_name": student.full_name,
        "mobile_no": student.mobile_no,
        "father_name": student.father_name,
        "father_mobile_no": student.father_mobile_no,
        "mother_name": student.mother_name,
        "mother_mobile_no": student.mother_mobile_no,
        "email": student.email,
        "date_of_birth": serialize_date_value(student.date_of_birth),
        "ssc_roll": student.ssc_roll,
        "ssc_reg": student.ssc_reg,
        "hsc_roll": student.hsc_roll,
        "hsc_reg": student.hsc_reg,
        "present_address": student.present_address,
        "permanent_address": student.permanent_address,
        "department": student.department_id,
        "session": student.session,
        "year": student.year,
        "semester": student.semester_id,
        "semester_title": student.semester.title,
        "admission_date": serialize_date_value(student.admission_date),
    }


def serialize_result_item(item):
    return {
        "id": item.id,
        "result_id": item.result_id,
        "student_id": item.student_id,
        "semester": item.semester_id,
        "semester_title": item.semester.title,
        "exam": item.exam,
        "course_code": item.course_code,
        "course_title": item.course_title,
        "credit": float(item.credit),
        "letter_grade": item.letter_grade,
        "grade_point": float(item.grade_point),
        "point_secured": float(item.point_secured),
    }


def serialize_result(result, include_items=True):
    payload = {
        "result_id": result.result_id,
        "student_name": result.student_name,
        "student_id": result.student_id,
        "session": result.session,
        "department": result.department_id,
        "semester": result.semester_id,
        "semester_title": result.semester.title,
        "exam": result.exam,
        "total_credit_offered": float(result.total_credit_offered),
        "total_credit_earned": float(result.total_credit_earned),
        "total_point_secured": float(result.total_point_secured),
        "grade_point_average": float(result.grade_point_average),
        "result": result.result,
    }
    if include_items:
        payload["items"] = [serialize_result_item(item) for item in result.items.all()]
    return payload


def serialize_result_bundle(results):
    results = list(results)
    if not results:
        return None

    first_result = results[0]
    semesters = {}
    for result in results:
        semester_key = str(result.semester_id)
        if semester_key not in semesters:
            semesters[semester_key] = {
                "semester_no": result.semester_id,
                "semester_title": result.semester.title,
                "results": [],
            }
        semesters[semester_key]["results"].append(serialize_result(result))

    return {
        "student": {
            "student_id": first_result.student_id,
            "student_name": first_result.student_name,
            "department": first_result.department_id,
            "session": first_result.session,
        },
        "semesters": list(semesters.values()),
    }


def serialize_one_time_fee(item):
    return {
        "id": item.id,
        "student_id": item.student_id,
        "department": item.department_id,
        "session": item.session,
        "fee_type": item.fee_type,
        "amount": float(item.amount),
        "payment_status": item.payment_status,
    }


def serialize_semester_fee(item):
    return {
        "id": item.id,
        "student_id": item.student_id,
        "department": item.department_id,
        "semester": item.semester_id,
        "semester_title": item.semester.title,
        "fee_type": item.fee_type,
        "amount": float(item.amount),
        "payment_status": item.payment_status,
    }


def serialize_fee_note(item):
    return {
        "id": item.id,
        "student_id": item.student_id,
        "fee_category": item.fee_category,
        "session": item.session,
        "semester": item.semester_id,
        "note": item.note,
    }
