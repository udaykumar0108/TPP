import { useEffect, useState, type FormEvent } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { api } from "./api";
import type {
  NavigationResponse,
  NotificationItem,
  Opportunity,
  OpportunityType,
  ParticipantSummary,
  Participation,
} from "./types";

function ErrorMessage({ message }: { message: string }) {
  return <div className="alert" role="alert">{message}</div>;
}

function Loading() {
  return <div className="loading" role="status">Loading…</div>;
}
  Navigate,
} from 'react-router-dom'

import DashboardLayout from './components/layouts/DashboardLayout'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import TPORegistration from './pages/TPORegistration'
import CollegeProfile from './pages/tpo/CollegeProfile'
import PlacementTeam from './pages/tpo/PlacementTeam'
import StudentManagement from './pages/tpo/StudentManagement'
import CollegeJobsAndPlacements from './pages/tpo/CollegeJobsAndPlacements'
import HRConnections from './pages/tpo/HRConnections'
import StudentProfile from './pages/student/StudentProfile'
import EventsManagement from './pages/events/EventsManagement'
import CreateJob from './modules/jobs/pages/CreateJob'
import EditJob from './modules/jobs/pages/EditJob'
import EligibleJobs from './modules/jobs/pages/EligibleJobs'
import HRJobDashboard from './modules/jobs/pages/HRJobDashboard'
import JobApplicants from './modules/jobs/pages/JobApplicants'
import JobDetails from './modules/jobs/pages/JobDetails'
import JobList from './modules/jobs/pages/JobList'
import JobSearch from './modules/jobs/pages/JobSearch'
import PublishConfirmation from './modules/jobs/pages/PublishConfirmation'
import StudentJobDetails from './modules/jobs/pages/StudentJobDetails'
import StudentJobDiscovery from './modules/jobs/pages/StudentJobDiscovery'
import TPOJobView from './modules/jobs/pages/TPOJobView'
import StudentRegistration from './pages/student/StudentRegistration'
import HRRegistration from './pages/HRRegistration'
import CompanyVerification from './pages/CompanyVerification'
import AccountRecovery from './pages/AccountRecovery'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminSettings from './pages/admin/AdminSettings'
import AdminVerificationQueue from './pages/admin/AdminVerificationQueue'
import ProtectedRoute from './auth/ProtectedRoute'
import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import Register from './pages/Register'
import StudentEvents from './pages/student/StudentEvents'
import Notifications from './pages/Notifications'
import Participations from './pages/student/Participations'
import StudentInterviews from './pages/student/StudentInterviews'
import LiveProjectList from './pages/liveProjects/LiveProjectList'
import LiveProjectForm from './pages/liveProjects/LiveProjectForm'
import LiveProjectDetails from './pages/liveProjects/LiveProjectDetails'
import LiveProjectApplications from './pages/liveProjects/LiveProjectApplications'
import LiveProjectWorkspace from './pages/liveProjects/LiveProjectWorkspace'

function AccessDenied() {
  return <div className="empty" role="alert">This page is not available for your account.</div>;
}

function Status({ value }: { value: string }) {
  return <span className={`status status-${value.toLowerCase()}`}>{value.replace(/_/g, " ")}</span>;
}

function OpportunityDiscovery() {
  const [items, setItems] = useState<Opportunity[]>([]);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<OpportunityType | "">("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const result = await api.opportunities({ search, type });
      setItems(result.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load opportunities");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function register(id: number) {
    setBusy(true);
    setError("");
    try {
      await api.register(id);
      window.alert("Your registration has been submitted.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  if (user?.role === 'HR') {
    if (user.accountStatus === 'PendingVerification') {
      return <Navigate to="/hr/company-verification" replace />
    }
    return <HRPortalRedirect />
  }

  return (
    <section>
      <div className="page-heading">
        <div><h1>Discover opportunities</h1>
          <p>Find events, internships, training programs, and projects.</p></div>
      </div>
      <form className="filters" onSubmit={(event) => { event.preventDefault(); void load(); }}>
        <input aria-label="Search opportunities" placeholder="Search opportunities" value={search}
          onChange={(event) => setSearch(event.target.value)} />
        <select aria-label="Opportunity category" value={type}
          onChange={(event) => setType(event.target.value as OpportunityType | "")}>
          <option value="">All categories</option><option value="EVENT">Events</option>
          <option value="INTERNSHIP">Internships</option><option value="TRAINING">Training</option>
          <option value="PROJECT">Projects</option>
        </select>
        <button className="button button-primary" type="submit">Search</button>
      </form>
      {error && <ErrorMessage message={error} />}
      {loading ? <Loading /> : items.length === 0 ? <div className="empty">No opportunities found.</div> :
        <div className="card-grid">{items.map((item) => <article className="card" key={item.id}>
          <div className="card-top"><span className="type-label">{item.opportunity_type}</span>
            {item.registration_deadline && <span className="muted">Deadline {new Date(item.registration_deadline).toLocaleDateString()}</span>}</div>
          <h2>{item.title}</h2><p>{item.description}</p>
          <div className="card-meta">{item.category && <span>{item.category}</span>}{item.location && <span>{item.location}</span>}</div>
          <div className="card-actions">
            <Link className="button button-light" to={`/opportunities/${item.id}`}>Details</Link>
            <button className="button button-primary" disabled={busy} onClick={() => void register(item.id)}>
              {item.requires_approval ? "Request to join" : "Register"}
            </button>
          </div>
        </article>)}</div>}
    </section>
  );
}

function OpportunityDetails() {
  const { id } = useParams();
  const [item, setItem] = useState<Opportunity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!id || !/^\d+$/.test(id)) {
      setError("Opportunity not found");
      setLoading(false);
      return;
    }
    api.opportunity(Number(id))
      .then(setItem)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load opportunity"))
      .finally(() => setLoading(false));
  }, [id]);
  async function register() {
    if (!item) return;
    setBusy(true);
    setError("");
    try { await api.register(item.id); window.alert("Your registration has been submitted."); }
    catch (e) { setError(e instanceof Error ? e.message : "Registration failed"); }
    finally { setBusy(false); }
// Prevent HR users from seeing the generic dashboard.
function RoleDashboard() {
  const { user } = useAuth()

  if (user?.role === 'HR') {
    if (user.accountStatus === 'PendingVerification') {
      return <Navigate to="/hr/company-verification" replace />
    }
    return <HRPortalRedirect />
  }
  return <section><div className="page-heading"><div>
    <Link to="/opportunities" className="back-link">← All opportunities</Link></div></div>
    {error && <ErrorMessage message={error} />}{loading ? <Loading /> : item &&
      <article className="detail-card"><span className="type-label">{item.opportunity_type}</span>
        <h1>{item.title}</h1><p>{item.description}</p>
        <dl><dt>Category</dt><dd>{item.category ?? "—"}</dd><dt>Location</dt><dd>{item.location ?? "—"}</dd>
          <dt>Starts</dt><dd>{item.starts_at ? new Date(item.starts_at).toLocaleString() : "To be announced"}</dd>
          <dt>Registration deadline</dt><dd>{item.registration_deadline ? new Date(item.registration_deadline).toLocaleString() : "No deadline listed"}</dd>
        </dl><button className="button button-primary" disabled={busy} onClick={() => void register()}>
          {item.requires_approval ? "Request to join" : "Register"}
        </button>
      </article>}
  </section>;
}

function MyParticipations() {
  const [items, setItems] = useState<Participation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function load() {
    try { setItems((await api.myParticipations()).items); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load registrations"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function cancel(id: number) {
    setError("");
    try { await api.cancelParticipation(id); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not cancel registration"); }
  }
  return <section><div className="page-heading"><div>
    <h1>My registrations</h1><p>Track applications, attendance, progress, and completion.</p></div></div>
    {error && <ErrorMessage message={error} />}{loading ? <Loading /> : items.length === 0 ?
      <div className="empty">You have not joined any opportunities yet. <Link to="/opportunities">Explore opportunities</Link>.</div> :
      <div className="table-wrap"><table><thead><tr><th>Opportunity</th><th>Type</th><th>Date</th><th>Status</th><th>Progress</th><th>Attendance</th><th>Certificate</th><th>Action</th></tr></thead>
        <tbody>{items.map((item) => <tr key={item.id}><td>{item.opportunity.title}</td><td>{item.opportunity.opportunity_type}</td>
          <td>{item.opportunity.starts_at ? new Date(item.opportunity.starts_at).toLocaleDateString() : "—"}</td>
          <td><Status value={item.status} /></td><td>{item.progress}%</td><td>{item.attendance ?? "—"}</td>
          <td>{item.certificate_reference ? "Available" : item.status === "COMPLETED" ? "Not issued" : "—"}</td>
          <td>{["PENDING", "REGISTERED", "APPROVED"].includes(item.status) &&
            <button className="button button-light" onClick={() => void cancel(item.id)}>Cancel</button>}</td></tr>)}</tbody></table></div>}
  </section>;
}
// Defines the application's routes and wraps dashboard pages in the shared layout.
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/tpo/register" element={<TPORegistration />} />
          <Route path="/student/register" element={<StudentRegistration />} />
          <Route path="/hr/register" element={<HRRegistration />} />

          <Route
            path="/verify-email"
            element={<AccountRecovery mode="verify" />}
          />

          <Route
            path="/forgot-password"
            element={<AccountRecovery mode="forgot" />}
          />

          <Route
            path="/reset-password"
            element={<AccountRecovery mode="reset" />}
          />

          <Route
            path="/hr/company-verification"
            element={
              <ProtectedRoute roles={['HR']}>
                <CompanyVerification />
              </ProtectedRoute>
            }
          />

          <Route
            path="/unauthorized"
            element={
              <div className="p-8 text-center text-slate-700">
                You do not have permission to access this page.
              </div>
            }
          />

          <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>

            <Route path="/" element={<HomeRedirect />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student']}>
                  <RoleDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/colleges"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminVerificationQueue kind="colleges" />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/companies"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminVerificationQueue kind="companies" />
                </ProtectedRoute>
              }
            />

            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute roles={['PlatformAdmin']}>
                  <AdminSettings />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/placement-team"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <PlacementTeam />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/college-jobs"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <CollegeJobsAndPlacements />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/hr-connections"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <HRConnections />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/college"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <CollegeProfile />
                </ProtectedRoute>
              }
            />

            <Route
              path="/tpo/students"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <StudentManagement />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/jobs"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentJobDiscovery />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/jobs/search"
              element={
                <ProtectedRoute roles={['Student']}>
                  <JobSearch />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/jobs/eligible"
              element={
                <ProtectedRoute roles={['Student']}>
                  <EligibleJobs />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/jobs/:jobId"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentJobDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/events"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentEvents />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/participations"
              element={
                <ProtectedRoute roles={['Student']}>
                  <Participations />
                </ProtectedRoute>
              }
            />

            <Route
              path="/student/interviews"
              element={
                <ProtectedRoute roles={['Student']}>
                  <StudentInterviews />
                </ProtectedRoute>
              }
            />

function ProviderParticipants() {
  const [items, setItems] = useState<ParticipantSummary[]>([]);
  const [search, setSearch] = useState("");
  const [certificates, setCertificates] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  async function load(term = search) {
    try { setItems((await api.participants(term)).items); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load participants"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function act(action: () => Promise<unknown>) {
    setError("");
    try { await action(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Action failed"); }
  }
  return <section><div className="page-heading"><div>
    <h1>Participants</h1><p>Review registrations and manage attendance and completion.</p></div></div>
    <form className="filters" onSubmit={(event) => { event.preventDefault(); void load(); }}>
      <input aria-label="Search participants" placeholder="Search participant email or opportunity" value={search}
        onChange={(event) => setSearch(event.target.value)} />
      <button className="button button-primary" type="submit">Search</button>
    </form>
    {error && <ErrorMessage message={error} />}{loading ? <Loading /> : items.length === 0 ?
      <div className="empty">No participants yet.</div> : <div className="table-wrap"><table>
        <thead><tr><th>Participant</th><th>Opportunity</th><th>Status</th><th>Attendance</th><th>Actions</th></tr></thead>
        <tbody>{items.map((item) => <tr key={item.id}><td>{item.student_email}</td>
          <td>{item.opportunity_title}</td><td><Status value={item.status} /></td><td>{item.attendance ?? "—"}</td>
          <td className="actions">{item.status === "PENDING" && <>
            <button className="button button-primary" onClick={() => void act(() => api.reviewParticipation(item.id, "APPROVED"))}>Approve</button>
            <button className="button button-light" onClick={() => void act(() => api.reviewParticipation(item.id, "REJECTED"))}>Reject</button></>}
            {["REGISTERED", "APPROVED"].includes(item.status) && <>
              <button className="button button-light" onClick={() => void act(() => api.recordAttendance(item.id, "PRESENT"))}>Present</button>
              <button className="button button-light" onClick={() => void act(() => api.recordAttendance(item.id, "ABSENT"))}>Absent</button>
              <button className="button button-light" onClick={() => void act(() => api.recordAttendance(item.id, "EXCUSED"))}>Excused</button>
              <input aria-label={`Certificate reference for ${item.student_email}`} placeholder="Certificate reference (optional)"
                value={certificates[item.id] ?? ""}
                onChange={(event) => setCertificates((current) => ({ ...current, [item.id]: event.target.value }))} />
              <button className="button button-light" onClick={() => void act(() => api.completeParticipation(item.id, certificates[item.id]))}>Complete</button></>}
          </td></tr>)}</tbody></table></div>}
  </section>;
}

function Notifications() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  async function load() {
    try { setItems((await api.notifications()).items); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load notifications"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);
  async function markAll() {
    setError("");
    try { await api.markAllRead(); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update notifications"); }
  }
  async function openNotification(item: NotificationItem) {
    setError("");
    try {
      if (!item.read_at) await api.markRead(item.id);
      if (item.link_type === "opportunity" && item.link_id) navigate(`/opportunities/${item.link_id}`);
      else if (item.link_type === "participation") navigate("/provider/participants");
      else if (!item.read_at) await load();
    }
    catch (e) { setError(e instanceof Error ? e.message : "Could not update notification"); }
  }
  return <section><div className="page-heading"><div>
    <h1>Notifications</h1><p>Opportunity alerts, deadlines, and participation updates.</p></div>
    <button className="button button-light" onClick={() => void markAll()}>Mark all as read</button></div>
    {error && <ErrorMessage message={error} />}{loading ? <Loading /> : items.length === 0 ?
      <div className="empty">You’re all caught up. New alerts will appear here.</div> :
      <div className="notification-list">{items.map((item) => <button type="button" key={item.id}
        className={`notification ${item.read_at ? "" : "unread"}`} onClick={() => void openNotification(item)}>
        <div><h2>{item.title}</h2><p>{item.message}</p><small>{new Date(item.created_at).toLocaleString()}</small></div>
        {!item.read_at && <span className="unread-dot" aria-label="Unread" />}
      </button>)}</div>}
  </section>;
}

function NotificationPreferences() {
  const [values, setValues] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const categories = [
    ["OPPORTUNITY_PUBLISHED", "New opportunities"],
    ["PARTICIPATION_STATUS", "Registration status updates"],
    ["ATTENDANCE_RECORDED", "Attendance updates"],
    ["PARTICIPATION_COMPLETED", "Completion and certificate updates"],
    ["DEADLINE_REMINDER", "Registration deadline reminders"],
    ["PARTICIPATION_CREATED", "New participant registrations"],
  ] as const;
  useEffect(() => {
    api.notificationPreferences()
      .then(({ items }) => setValues(Object.fromEntries(items.map((item) => [item.notification_type, item.enabled]))))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not load preferences"))
      .finally(() => setLoading(false));
  }, []);
  async function save() {
    setError("");
    setSaved(false);
    try {
      await api.saveNotificationPreferences(values);
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save preferences");
    }
  }
  return <section><div className="page-heading"><div>
    <h1>Notification preferences</h1><p>Choose which in-app opportunity updates you receive.</p></div></div>
    {error && <ErrorMessage message={error} />}{loading ? <Loading /> : <div className="preferences-card">
      {categories.map(([key, label]) => <label className="preference-row" key={key}>
        <span>{label}</span><input type="checkbox" checked={values[key] ?? true}
          onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.checked }))} />
      </label>)}
      <div className="preference-actions">{saved && <span className="success-text">Preferences saved.</span>}
        <button className="button button-primary" onClick={() => void save()}>Save preferences</button></div>
    </div>}</section>;
}
            <Route
              path="/careers"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <HRJobDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobList />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/dashboard"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <HRJobDashboard />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/list"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobList />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/create"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <CreateJob />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/tpo-view"
              element={
                <ProtectedRoute roles={['TPO']}>
                  <TPOJobView />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/edit"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <EditJob />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/:jobId/edit"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <EditJob />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/published"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <PublishConfirmation />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/:jobId/published"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <PublishConfirmation />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/applicants"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobApplicants />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/:jobId/applicants"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobApplicants />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/details"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobDetails />
                </ProtectedRoute>
              }
            />

            <Route
              path="/jobs/:jobId"
              element={
                <ProtectedRoute roles={['TPO', 'HR']}>
                  <JobDetails />
                </ProtectedRoute>
              }
            />

function App() {
  const [navigation, setNavigation] = useState<NavigationResponse | null>(null);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    let active = true;
    if (sessionStorage.getItem("tpp_access_token")) {
      Promise.all([api.navigation(), api.unreadCount()])
        .then(([nav, count]) => { if (active) { setNavigation(nav); setUnread(count.count); setError(""); } })
        .catch((e: unknown) => {
          if (active) {
            sessionStorage.removeItem("tpp_access_token");
            setNavigation(null);
            setError(e instanceof Error ? e.message : "Could not load account navigation");
          }
        });
    } else {
      setNavigation(null);
    }
    return () => { active = false; };
  }, [location.pathname]);
  useEffect(() => {
    const refreshUnread = () => {
      void api.unreadCount().then(({ count }) => setUnread(count))
        .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not refresh notification count"));
    };
    window.addEventListener("tpp:notifications-updated", refreshUnread);
    return () => window.removeEventListener("tpp:notifications-updated", refreshUnread);
  }, []);

  async function connectAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sessionStorage.setItem("tpp_access_token", tokenInput.trim());
    try {
      const [nav, count] = await Promise.all([api.navigation(), api.unreadCount()]);
      setNavigation(nav);
      setUnread(count.count);
      setError("");
      setTokenInput("");
    } catch (e) {
      sessionStorage.removeItem("tpp_access_token");
      setError(e instanceof Error ? e.message : "Token validation failed");
    }
  }

  function logout() {
    sessionStorage.removeItem("tpp_access_token");
    setNavigation(null);
    navigate("/");
  }
            <Route
              path="/live-projects"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectList />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/create"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'PlatformAdmin']}>
                  <LiveProjectForm />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/edit"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'PlatformAdmin']}>
                  <LiveProjectForm />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/applications"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'PlatformAdmin']}>
                  <LiveProjectApplications />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/team"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'PlatformAdmin']}>
                  <LiveProjectApplications />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/workspace"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/tasks"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/progress"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/deliverables"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId/review"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectWorkspace />
                </ProtectedRoute>
              }
            />

            <Route
              path="/live-projects/:projectId"
              element={
                <ProtectedRoute roles={['TPO', 'HR', 'Student', 'PlatformAdmin']}>
                  <LiveProjectDetails />
                </ProtectedRoute>
              }
            />

          </Route>

  if (!navigation) {
    return <main className="sign-in-page"><form className="sign-in-card" onSubmit={(event) => void connectAccount(event)}>
      <span className="brand-mark">T</span><p className="eyebrow">TRAINING &amp; PLACEMENT PLATFORM</p>
      <h1>Connect your account</h1><p>Use an access token issued by your platform authentication service.</p>
      {error && <ErrorMessage message={error} />}
      <label htmlFor="access-token">Access token</label>
      <textarea id="access-token" required rows={4} value={tokenInput}
        onChange={(event) => setTokenInput(event.target.value)} placeholder="Paste your bearer access token" />
      <button className="button button-primary" type="submit">Continue</button>
      <small>Authentication is provided by the shared platform service; tokens are kept for this browser session only.</small>
    </form></main>;
  }

  return <div className="app-shell"><aside className="sidebar">
    <Link className="brand" to="/opportunities"><span className="brand-mark">T</span><span>TPP<span className="brand-sub">Career platform</span></span></Link>
    <div className="nav-caption">WORKSPACE</div>
    <nav>{(navigation?.items ?? []).map((item) => <NavLink key={item.path} to={item.path} onClick={() => document.body.classList.remove("menu-open")} className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
      <span>{item.label}</span>{item.path === "/notifications" && unread > 0 && <span className="badge">{unread}</span>}
    </NavLink>)}</nav>
    <div className="sidebar-bottom"><span className="role-label">{navigation?.role ?? "Account"}</span>
      <button className="logout" onClick={logout}>Sign out</button></div>
  </aside><main className="main-content"><header className="topbar"><button className="mobile-menu" onClick={() => document.body.classList.toggle("menu-open")} aria-label="Toggle navigation">☰</button>
    <span>Training &amp; Placement Platform</span><span className="topbar-right">Workspace / {location.pathname.slice(1).replace("/", " / ")}</span>
    <details className="profile-menu"><summary><span className="avatar">U</span>{navigation.role}</summary>
      <button onClick={logout}>Sign out</button></details></header>
    <div className="content">{error && <ErrorMessage message={`${error}. Sign in to the platform and provide a valid access token to continue.`} />}
      <Routes><Route path="/" element={<OpportunityDiscovery />} /><Route path="/opportunities" element={<OpportunityDiscovery />} />
        <Route path="/opportunities/:id" element={<OpportunityDetails />} />
        <Route path="/participations" element={navigation.role === "STUDENT" ? <MyParticipations /> : <AccessDenied />} />
        <Route path="/provider/participants" element={navigation.items.some((item) => item.path === "/provider/participants") ? <ProviderParticipants /> : <AccessDenied />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/notification-preferences" element={<NotificationPreferences />} />
        <Route path="*" element={<OpportunityDiscovery />} /></Routes>
    </div></main></div>;
}

export default App;
