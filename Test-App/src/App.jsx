import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

// Home folder
import Home from "./Home/Home";
import Notices from "./Home/Notices";
import Results from "./Home/Results";
import ApplyNow from "./Home/ApplyNow";

// Student folder
import StudentLogin from "./Student/StudentLogin";
import StudentDashboard from "./Student/StudentDashboard";
import IndividualResult from "./Student/IndividualResult";
import IndividualTuitionFee from "./Student/IndividualTuitionFee";
import Routine from "./Student/Routine";
import Profile from "./Student/Profile";

// Admin folder
import AdminLogin from "./Admin/AdminLogin";
import AdminDashboard from "./Admin/AdminDashboard";
import ManageStudent from "./Admin/ManageStudent";
import ManageRoutine from "./Admin/ManageRoutine";
import ManageResult from "./Admin/ManageResult";
import ManageTuitionFees from "./Admin/ManageTuitionFees";
import AddNewStudent from "./Admin/AddNewStudent";
import ManageNotice from "./Admin/ManageNotice";
import NewApplicant from "./Admin/NewApplicant";

import ProtectedRoute from "./components/ProtectedRoute";
import PublicOnlyRoute from "./components/PublicOnlyRoute";
import { adminApi, studentApi } from "./lib/api";
import {
  clearAdminSessionCache,
  clearStudentSessionCache,
  getAdminSessionCache,
  getStudentSessionCache,
  saveAdminSession,
  saveStudentSession,
} from "./lib/session";

function App() {
  const [adminSession, setAdminSession] = useState(getAdminSessionCache());
  const [studentSession, setStudentSession] = useState(getStudentSessionCache());
  const [adminLoading, setAdminLoading] = useState(true);
  const [studentLoading, setStudentLoading] = useState(true);

  useEffect(() => {
    let active = true;

    adminApi
      .session()
      .then((data) => {
        if (!active) return;
        saveAdminSession(data);
        setAdminSession(data);
      })
      .catch(() => {
        if (!active) return;
        clearAdminSessionCache();
        setAdminSession(null);
      })
      .finally(() => {
        if (active) setAdminLoading(false);
      });

    studentApi
      .session()
      .then((data) => {
        if (!active) return;
        saveStudentSession(data);
        setStudentSession(data);
      })
      .catch(() => {
        if (!active) return;
        clearStudentSessionCache();
        setStudentSession(null);
      })
      .finally(() => {
        if (active) setStudentLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route
          path="/student-login"
          element={
            <PublicOnlyRoute
              session={studentSession}
              loading={studentLoading}
              redirectTo="/student"
            >
              <StudentLogin />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/admin-login"
          element={
            <PublicOnlyRoute
              session={adminSession}
              loading={adminLoading}
              redirectTo="/admin"
            >
              <AdminLogin />
            </PublicOnlyRoute>
          }
        />
        <Route path="/apply" element={<ApplyNow />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin" session={adminSession} loading={adminLoading}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/manage-students"
          element={
            <ProtectedRoute allowedRole="admin" session={adminSession} loading={adminLoading}>
              <ManageStudent />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manage-routine"
          element={
            <ProtectedRoute allowedRole="admin" session={adminSession} loading={adminLoading}>
              <ManageRoutine />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manage-results"
          element={
            <ProtectedRoute allowedRole="admin" session={adminSession} loading={adminLoading}>
              <ManageResult />
            </ProtectedRoute>
          }
        />
        <Route path="/notices" element={<Notices />} />
        <Route path="/results" element={<Results />} />
        <Route
          path="/manage-fees"
          element={
            <ProtectedRoute allowedRole="admin" session={adminSession} loading={adminLoading}>
              <ManageTuitionFees />
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-new-student"
          element={
            <ProtectedRoute allowedRole="admin" session={adminSession} loading={adminLoading}>
              <AddNewStudent />
            </ProtectedRoute>
          }
        />
        <Route
          path="/manage-notices"
          element={
            <ProtectedRoute allowedRole="admin" session={adminSession} loading={adminLoading}>
              <ManageNotice />
            </ProtectedRoute>
          }
        />
        <Route
          path="/new-applicants"
          element={
            <ProtectedRoute allowedRole="admin" session={adminSession} loading={adminLoading}>
              <NewApplicant />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRole="student" session={studentSession} loading={studentLoading}>
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/result"
          element={
            <ProtectedRoute allowedRole="student" session={studentSession} loading={studentLoading}>
              <IndividualResult />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/fees"
          element={
            <ProtectedRoute allowedRole="student" session={studentSession} loading={studentLoading}>
              <IndividualTuitionFee />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/routine"
          element={
            <ProtectedRoute allowedRole="student" session={studentSession} loading={studentLoading}>
              <Routine />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/profile"
          element={
            <ProtectedRoute allowedRole="student" session={studentSession} loading={studentLoading}>
              <Profile />
            </ProtectedRoute>
          }
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
