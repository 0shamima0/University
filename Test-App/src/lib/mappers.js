export function mapDepartmentOptions(items = []) {
  return items.map((item) => ({
    code: item.code,
    name: item.name,
    label: `${item.name} (${item.code})`,
  }));
}

export function mapSemesterOptions(items = []) {
  return items.map((item) => ({
    semesterNo: item.semester_no,
    title: item.title,
  }));
}

export function mapApplicant(item) {
  return {
    id: item.application_no,
    applicationNo: item.application_no,
    name: item.full_name,
    fatherName: item.father_name,
    motherName: item.mother_name,
    nationality: item.nationality,
    religion: item.religion,
    email: item.email,
    mobile: item.mobile_no,
    fatherMobile: item.father_mobile_no,
    motherMobile: item.mother_mobile_no,
    presentAddress: item.present_address,
    permanentAddress: item.permanent_address,
    sscRoll: item.ssc_roll,
    sscReg: item.ssc_reg,
    sscResult: item.ssc_result,
    hscRoll: item.hsc_roll,
    hscReg: item.hsc_reg,
    hscResult: item.hsc_result,
    subject: item.preferred_department,
    status: item.status,
    appliedAt: item.applied_date,
  };
}

export function mapStudent(item) {
  const year = yearFromSemester(item.semester) || normalizeYear(item.year);
  return {
    id: item.student_id,
    studentId: item.student_id,
    name: item.full_name,
    fullName: item.full_name,
    fatherName: item.father_name,
    fatherMobile: item.father_mobile_no,
    motherName: item.mother_name,
    motherMobile: item.mother_mobile_no,
    email: item.email,
    mobile: item.mobile_no,
    dob: item.date_of_birth,
    sscRoll: item.ssc_roll,
    sscReg: item.ssc_reg,
    hscRoll: item.hsc_roll,
    hscReg: item.hsc_reg,
    presentAddress: item.present_address,
    permanentAddress: item.permanent_address,
    address: item.present_address,
    dept: item.department,
    session: item.session,
    year,
    semester: item.semester_title || semesterTitleFromNo(item.semester),
    semesterNo: item.semester,
    admissionDate: item.admission_date,
  };
}

export function mapNotice(item) {
  return {
    id: item.id,
    title: item.notice_title,
    type: item.notice_type,
    audience: item.audience,
    date: item.post_date,
    description: item.description || "",
    details: item.description || "",
    file: item.attachment_url || "",
    fileName: item.attachment_name || "",
    fileType: item.attachment_type || "",
    contentType: item.attachment_url && item.description ? "both" : item.attachment_url ? "file" : "text",
    attachment: item.attachment_url
      ? {
          url: item.attachment_url,
          name: item.attachment_name,
          type: normalizeAttachmentType(item.attachment_type),
        }
      : null,
  };
}

export function mapRoutine(item) {
  return {
    id: item.id,
    dept: item.department,
    semester: item.semester_title || semesterTitleFromNo(item.semester),
    semesterNo: item.semester,
    uploadedAt: item.upload_date,
    file: item.attachment_url,
    fileName: item.attachment_name,
    fileType: item.attachment_type,
  };
}

export function mapResult(item) {
  return {
    id: item.result_id,
    resultId: item.result_id,
    name: item.student_name,
    studentId: item.student_id,
    session: item.session,
    dept: item.department,
    semester: item.semester_title || semesterTitleFromNo(item.semester),
    semesterNo: item.semester,
    exam: item.exam,
    creditsOffered: `${item.total_credit_offered ?? ""}`,
    creditsEarned: `${item.total_credit_earned ?? ""}`,
    totalPoints: `${item.total_point_secured ?? ""}`,
    gpa: `${item.grade_point_average ?? ""}`,
    result: item.result,
    rows: (item.items || []).map((row) => ({
      id: row.id,
      courseCode: row.course_code,
      courseTitle: row.course_title,
      credit: `${row.credit ?? ""}`,
      letterGrade: row.letter_grade,
      gradePoint: `${row.grade_point ?? ""}`,
      pointSecured: `${row.point_secured ?? ""}`,
    })),
  };
}

export function mapResultBundle(bundle) {
  if (!bundle) return null;
  const semesters = {};
  (bundle.semesters || []).forEach((semesterItem) => {
    const title = semesterItem.semester_title || semesterTitleFromNo(semesterItem.semester_no);
    const mappedResults = {};
    (semesterItem.results || []).forEach((result) => {
      const key = normalizeExamKey(result.exam);
      mappedResults[key] = {
        exam: result.exam,
        gpa: `${result.grade_point_average ?? ""}`,
        result: result.result,
        courses: (result.items || []).map((item) => ({
          code: item.course_code,
          title: item.course_title,
          credit: item.credit,
          grade: item.letter_grade,
          gp: item.grade_point,
        })),
      };
    });
    semesters[title] = mappedResults;
  });

  return {
    name: bundle.student?.student_name || "Student",
    studentId: bundle.student?.student_id || "",
    dept: bundle.student?.department || "",
    session: bundle.student?.session || "",
    semesters,
  };
}

export function mapOneTimeFee(item) {
  return {
    id: item.id,
    studentId: item.student_id,
    dept: item.department,
    session: item.session,
    feeType: item.fee_type,
    amount: Number(item.amount || 0),
    paymentStatus: item.payment_status,
  };
}

export function mapSemesterFee(item) {
  return {
    id: item.id,
    studentId: item.student_id,
    dept: item.department,
    semesterNo: item.semester,
    semester: item.semester_title || semesterTitleFromNo(item.semester),
    feeType: item.fee_type,
    amount: Number(item.amount || 0),
    paymentStatus: item.payment_status,
  };
}

export function buildStudentFeeRecord(student, oneTimeFees = [], semesterFees = [], feeNotes = []) {
  const normalizedOneTimeFees = oneTimeFees.map((item) =>
    item?.feeType ? item : mapOneTimeFee(item)
  );
  const normalizedSemesterFees = semesterFees.map((item) =>
    item?.feeType ? item : mapSemesterFee(item)
  );
  const oneTime = {};
  normalizedOneTimeFees.forEach((item) => {
    const feeType = item.feeType || item.fee_type;
    const amount = Number(item.amount || 0);
    const paymentStatus = item.paymentStatus || item.payment_status;
    const keyMap = {
      "Admission Fee": ["admissionFee", "admissionPaid"],
      "Library Fee": ["libraryFee", "libraryPaid"],
      "Lab Fee": ["labFee", "labPaid"],
      "ID Card Fee": ["idCardFee", "idCardPaid"],
    };
    const pair = keyMap[feeType];
    if (pair) {
      oneTime[pair[0]] = amount;
      oneTime[pair[1]] = paymentStatus === "Paid";
    }
  });

  const semesters = {};
  normalizedSemesterFees.forEach((item) => {
    const semTitle = item.semester_title || item.semester || semesterTitleFromNo(item.semesterNo);
    const feeType = item.feeType || item.fee_type;
    const amount = Number(item.amount || 0);
    const paymentStatus = item.paymentStatus || item.payment_status;
    const current = semesters[semTitle] || {};
    const keyMap = {
      "Semester Fee": ["semFee", "semPaid"],
      "Mid Term Exam Fee": ["midFee", "midPaid"],
      "Semester Final Exam Fee": ["finalFee", "finalPaid"],
      "Mark Sheet Fee": ["markSheetFee", "markSheetPaid"],
    };
    const pair = keyMap[feeType];
    if (pair) {
      current[pair[0]] = amount;
      current[pair[1]] = paymentStatus === "Paid";
    }
    const paidFlags = ["semPaid", "midPaid", "finalPaid", "markSheetPaid"].map((key) => Boolean(current[key]));
    const paidCount = paidFlags.filter(Boolean).length;
    current.paid = paidCount === paidFlags.length;
    current.status = paidCount === 0 ? "unpaid" : paidCount === paidFlags.length ? "paid" : "partial";
    semesters[semTitle] = current;
  });

  const notes = feeNotes.map((item) => ({
    id: item.id,
    feeCategory: item.fee_category || item.feeCategory,
    session: item.session || "",
    semester: item.semester || null,
    note: item.note,
  }));

  return {
    id: student.id,
    studentId: student.id,
    name: student.name,
    dept: student.dept,
    runningSem: student.semester,
    runningSemNo: student.semesterNo,
    oneTime,
    semesters,
    notes,
    rawOneTime: normalizedOneTimeFees,
    rawSemester: normalizedSemesterFees,
  };
}

export function buildAdminDashboardStats(summary) {
  return [
    {
      label: "Total Students",
      value: summary.total_students ?? 0,
      change: "Current records",
      icon: "👥",
      color: "#3b82f6",
    },
    {
      label: "Applicants",
      value: summary.total_applicants ?? 0,
      change: "Application records",
      icon: "📋",
      color: "#f59e0b",
    },
    {
      label: "Notices",
      value: summary.active_notices ?? 0,
      change: "Published notices",
      icon: "📢",
      color: "#10b981",
    },
    {
      label: "Departments",
      value: summary.total_departments ?? 0,
      change: "Active departments",
      icon: "🏛️",
      color: "#8b5cf6",
    },
    {
      label: "Results",
      value: summary.published_results ?? 0,
      change: "Published result sets",
      icon: "📊",
      color: "#ef4444",
    },
  ];
}

function normalizeExamKey(exam) {
  const value = (exam || "").toLowerCase();
  return value.includes("mid") ? "midTerm" : "semFinal";
}

function semesterTitleFromNo(value) {
  if (!value) return "";
  const suffix = { 1: "st", 2: "nd", 3: "rd" }[value] || "th";
  return `${value}${suffix} Semester`;
}

function normalizeYear(value) {
  if (!value) return "";
  if (String(value).toLowerCase().includes("year")) {
    return value.replace(/\s+year/i, "");
  }
  return value;
}

function yearFromSemester(value) {
  const semesterNo = Number(value);
  if (!semesterNo) return "";
  if (semesterNo <= 2) return "1st";
  if (semesterNo <= 4) return "2nd";
  if (semesterNo <= 6) return "3rd";
  if (semesterNo <= 8) return "4th";
  return "";
}

function normalizeAttachmentType(type = "") {
  const lowered = type.toLowerCase();
  if (lowered.includes("pdf")) return "pdf";
  if (lowered.includes("png")) return "png";
  if (lowered.includes("jpg") || lowered.includes("jpeg")) return "jpg";
  return lowered || "file";
}
