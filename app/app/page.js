```jsx
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const initialTabs = [
  "الرئيسية", "المهام", "الكامبات", "التركيز",
  "الملاحظات", "التقويم", "حسابي"
];

export default function Home() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({ xp: 0, level: 1 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState("الرئيسية");
  const [message, setMessage] = useState("");

  const [authMode, setAuthMode] = useState("login");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [tasks, setTasks] = useState([]);
  const [taskTitle, setTaskTitle] = useState("");

  const [camps, setCamps] = useState([]);
  const [campName, setCampName] = useState("");
  const [campDays, setCampDays] = useState("7");
  const [campGoals, setCampGoals] = useState("");

  const [notes, setNotes] = useState([]);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [editingNote, setEditingNote] = useState(null);

  const [events, setEvents] = useState([]);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState("");

  const [timerMinutes, setTimerMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [selectedCamp, setSelectedCamp] = useState("");

  const [profileName, setProfileName] = useState("");
  const [theme, setTheme] = useState("dark");

  useEffect(() => {
    const savedTheme = localStorage.getItem("aplus-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
  }, []);

  useEffect(() => {
    localStorage.setItem("aplus-theme", theme);
  }, [theme]);

  const xpLevel = Math.floor((profile.xp || 0) / 100) + 1;
  const xpProgress = (profile.xp || 0) % 100;

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    background: "var(--input-bg)",
    color: "var(--text)",
    border: "1px solid var(--border)",
    borderRadius: 11,
    padding: "13px 14px",
    margin: "7px 0 14px",
    fontSize: 15,
    outline: "none"
  };

  const buttonStyle = {
    background: "var(--accent-strong)",
    color: "white",
    border: 0,
    borderRadius: 10,
    padding: "11px 16px",
    cursor: "pointer",
    fontWeight: 700
  };

  const cardStyle = {
    background: "var(--panel)",
    border: "1px solid var(--border)",
    borderRadius: 16,
    padding: 18,
    marginBottom: 15
  };

  const muted = { color: "var(--muted)" };

  function notify(text) {
    setMessage(text);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function loadData(currentUser) {
    const uid = currentUser.id;

    const results = await Promise.all([
      supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
      supabase.from("tasks").select("*").eq("user_id", uid).order("created_at", { ascending: false }),
      supabase.from("camps").select("*").eq("user_id", uid).order("created_at", { ascending: false }),
      supabase.from("camp_goals").select("*").eq("user_id", uid),
      supabase.from("notes").select("*").eq("user_id", uid).order("updated_at", { ascending: false }),
      supabase.from("calendar_events").select("*").eq("user_id", uid).order("event_date", { ascending: true })
    ]);

    const [p, t, c, g, n, e] = results;

    if (p.error) notify("خطأ تحميل الملف الشخصي: " + p.error.message);
    if (t.error) notify("خطأ تحميل المهام: " + t.error.message);
    if (c.error) notify("خطأ تحميل الكامبات: " + c.error.message);
    if (g.error) notify("خطأ تحميل الأهداف: " + g.error.message);
    if (n.error) notify("خطأ تحميل الملاحظات: " + n.error.message);
    if (e.error) notify("خطأ تحميل التقويم: " + e.error.message);

    if (p.data) {
      setProfile({
        xp: Number(p.data.xp || 0),
        level: Number(p.data.level || 1)
      });
      setProfileName(p.data.full_name || currentUser.user_metadata?.full_name || "");
    }

    if (t.data) {
      setTasks(t.data.map(x => ({
        id: x.id,
        name: x.title,
        done: x.completed
      })));
    }

    if (c.data) {
      setCamps(c.data.map(x => ({
        id: x.id,
        name: x.name,
        days: x.duration,
        startDate: x.start_date,
        goals: (g.data || [])
          .filter(goal => goal.camp_id === x.id)
          .map(goal => ({
            id: goal.id,
            name: goal.title,
            done: goal.completed
          }))
      })));
    }

    if (n.data) setNotes(n.data);
    if (e.data) setEvents(e.data);
  }

  useEffect(() => {
    let active = true;

    async function start() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) notify(error.message);

      if (data.session?.user) {
        setUser(data.session.user);
        await loadData(data.session.user);
      }

      if (active) setLoading(false);
    }

    start();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;

        if (session?.user) {
          setUser(session.user);
          if (event === "SIGNED_IN") {
            setTimeout(() => {
              if (active) loadData(session.user);
            }, 0);
          }
        } else {
          setUser(null);
          setTasks([]);
          setCamps([]);
          setNotes([]);
          setEvents([]);
          setProfile({ xp: 0, level: 1 });
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!running) return;

    const interval = setInterval(() => {
      setSecondsLeft(old => {
        if (old <= 1) {
          clearInterval(interval);
          setRunning(false);
          finishTimer(timerMinutes * 60);
          return 0;
        }
        return old - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [running]);

  async function updateXP(amount) {
    if (!user) return;

    const nextXP = Math.max(0, Number(profile.xp || 0) + amount);
    const nextLevel = Math.floor(nextXP / 100) + 1;

    const { error } = await supabase
      .from("profiles")
      .update({ xp: nextXP, level: nextLevel })
      .eq("id", user.id);

    if (error) {
      notify("تم حفظ التغيير لكن لم يتم تحديث XP: " + error.message);
      return;
    }

    setProfile({ xp: nextXP, level: nextLevel });
  }

  async function handleAuth(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      if (authMode === "signup") {
        if (!fullName.trim() || !username.trim()) {
          notify("اكتب الاسم واسم المستخدم");
          return;
        }

        const { data: existing, error: checkError } = await supabase
          .from("profiles")
          .select("id")
          .ilike("username", username.trim())
          .limit(1);

        if (checkError) {
          notify("تعذر فحص اسم المستخدم: " + checkError.message);
          return;
        }

        if (existing?.length) {
          notify("اسم المستخدم مستخدم بالفعل");
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              username: username.trim()
            }
          }
        });

        if (error) {
          notify("تعذر إنشاء الحساب: " + error.message);
        } else if (!data.session) {
          notify("تم إنشاء الحساب. افتح بريدك الإلكتروني وأكد الحساب ثم سجل الدخول.");
          setAuthMode("login");
        } else {
          notify("تم إنشاء الحساب بنجاح");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) notify("بيانات الدخول غير صحيحة: " + error.message);
        else notify("تم تسجيل الدخول");
      }
    } catch (err) {
      notify("حدث خطأ: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    if (!email.trim()) {
      notify("اكتب بريدك الإلكتروني أولًا");
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: window.location.origin + "/app" }
    );

    notify(error ? error.message : "تم إرسال رابط استعادة كلمة المرور إذا كان البريد مسجلًا");
  }

  async function logout() {
    setRunning(false);
    const { error } = await supabase.auth.signOut();
    if (error) notify(error.message);
  }

  async function addTask(e) {
    e?.preventDefault();

    if (!taskTitle.trim()) return notify("اكتب اسم المهمة");

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: user.id,
        title: taskTitle.trim(),
        completed: false
      })
      .select()
      .single();

    if (error) return notify("خطأ إضافة المهمة: " + error.message);

    setTasks(old => [{ id: data.id, name: data.title, done: false }, ...old]);
    setTaskTitle("");
    notify("تمت إضافة المهمة");
  }

  async function toggleTask(item) {
    const next = !item.done;

    const { error } = await supabase
      .from("tasks")
      .update({ completed: next })
      .eq("id", item.id)
      .eq("user_id", user.id);

    if (error) return notify("خطأ تحديث المهمة: " + error.message);

    setTasks(old => old.map(x =>
      x.id === item.id ? { ...x, done: next } : x
    ));

    await updateXP(next ? 10 : -10);
    notify(next ? "أحسنت! حصلت على 10 XP" : "تم إلغاء إنجاز المهمة");
  }

  async function deleteTask(id) {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return notify("خطأ حذف المهمة: " + error.message);

    setTasks(old => old.filter(x => x.id !== id));
    notify("تم حذف المهمة");
  }

  async function addCamp(e) {
    e?.preventDefault();

    if (!campName.trim()) return notify("اكتب اسم الكامب");
    if (!Number.isInteger(Number(campDays)) || Number(campDays) < 1) {
      return notify("اكتب مدة صحيحة");
    }

    const { data: camp, error } = await supabase
      .from("camps")
      .insert({
        user_id: user.id,
        name: campName.trim(),
        duration: Number(campDays),
        start_date: new Date().toISOString().slice(0, 10)
      })
      .select()
      .single();

    if (error) return notify("خطأ إنشاء الكامب: " + error.message);
        const names = campGoals.split("\n").map(x => x.trim()).filter(Boolean);
    let goals = [];

    if (names.length) {
      const { data, error: goalError } = await supabase
        .from("camp_goals")
        .insert(names.map(title => ({
          user_id: user.id,
          camp_id: camp.id,
          title,
          completed: false
        })))
        .select();

      if (goalError) {
        notify("الكامب اتحفظ لكن الأهداف لم تحفظ: " + goalError.message);
      } else {
        goals = (data || []).map(x => ({
          id: x.id,
          name: x.title,
          done: x.completed
        }));
      }
    }

    setCamps(old => [{
      id: camp.id,
      name: camp.name,
      days: camp.duration,
      startDate: camp.start_date,
      goals
    }, ...old]);

    setCampName("");
    setCampDays("7");
    setCampGoals("");
    if (!names.length || goals.length) notify("تم إنشاء الكامب بنجاح");
  }

  async function toggleGoal(campId, goal) {
    const next = !goal.done;

    const { error } = await supabase
      .from("camp_goals")
      .update({ completed: next })
      .eq("id", goal.id)
      .eq("user_id", user.id);

    if (error) return notify("خطأ تحديث الهدف: " + error.message);

    setCamps(old => old.map(c =>
      c.id === campId
        ? { ...c, goals: c.goals.map(g =>
            g.id === goal.id ? { ...g, done: next } : g
          )}
        : c
    ));

    await updateXP(next ? 5 : -5);
    notify(next ? "تم إنجاز الهدف +5 XP" : "تم إلغاء إنجاز الهدف");
  }

  async function deleteCamp(id) {
    const { error: goalError } = await supabase
      .from("camp_goals")
      .delete()
      .eq("camp_id", id)
      .eq("user_id", user.id);

    if (goalError) return notify("تعذر حذف الأهداف: " + goalError.message);

    const { error } = await supabase
      .from("camps")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return notify("تعذر حذف الكامب: " + error.message);

    setCamps(old => old.filter(c => c.id !== id));
    notify("تم حذف الكامب");
  }

  async function saveNote(e) {
    e.preventDefault();

    if (!noteTitle.trim() && !noteContent.trim()) {
      return notify("اكتب عنوان الملاحظة أو محتواها");
    }

    let result;

    if (editingNote) {
      result = await supabase
        .from("notes")
        .update({
          title: noteTitle.trim(),
          content: noteContent,
          updated_at: new Date().toISOString()
        })
        .eq("id", editingNote)
        .eq("user_id", user.id)
        .select()
        .single();
    } else {
      result = await supabase
        .from("notes")
        .insert({
          user_id: user.id,
          title: noteTitle.trim(),
          content: noteContent
        })
        .select()
        .single();
    }

    if (result.error) return notify("خطأ حفظ الملاحظة: " + result.error.message);

    if (editingNote) {
      setNotes(old => old.map(n => n.id === editingNote ? result.data : n));
    } else {
      setNotes(old => [result.data, ...old]);
    }

    setEditingNote(null);
    setNoteTitle("");
    setNoteContent("");
    notify("تم حفظ الملاحظة");
  }

  function editNote(note) {
    setEditingNote(note.id);
    setNoteTitle(note.title || "");
    setNoteContent(note.content || "");
    setTab("الملاحظات");
  }

  async function deleteNote(id) {
    const { error } = await supabase
      .from("notes")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return notify("خطأ حذف الملاحظة: " + error.message);

    setNotes(old => old.filter(n => n.id !== id));
    notify("تم حذف الملاحظة");
  }

  async function addEvent(e) {
    e.preventDefault();

    if (!eventTitle.trim() || !eventDate) {
      return notify("اكتب اسم الموعد وحدد تاريخه");
    }

    const { data, error } = await supabase
      .from("calendar_events")
      .insert({
        user_id: user.id,
        title: eventTitle.trim(),
        event_date: eventDate
      })
      .select()
      .single();

    if (error) return notify("خطأ إضافة الموعد: " + error.message);

    setEvents(old => [...old, data].sort((a, b) =>
      a.event_date.localeCompare(b.event_date)
    ));

    setEventTitle("");
    setEventDate("");
    notify("تم حفظ الموعد");
  }

  async function deleteEvent(id) {
    const { error } = await supabase
      .from("calendar_events")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return notify("خطأ حذف الموعد: " + error.message);

    setEvents(old => old.filter(x => x.id !== id));
    notify("تم حذف الموعد");
  }

  function startTimer() {
    if (!selectedCamp) {
      return notify("اختار كامب علشان نربط جلسة التركيز بيه");
    }

    if (secondsLeft <= 0) setSecondsLeft(timerMinutes * 60);
    setRunning(true);
    setMessage("");
  }

  async function finishTimer(completedSeconds) {
    setRunning(false);

    if (!selectedCamp || !user) {
      notify("انتهى وقت التركيز");
      return;
    }

    const { error } = await supabase
      .from("focus_sessions")
      .insert({
        user_id: user.id,
        camp_id: selectedCamp,
        duration_seconds: timerMinutes * 60,
        completed_seconds: completedSeconds,
        completed: completedSeconds >= timerMinutes * 60
      });

    if (error) {
      notify("انتهى المؤقت لكن لم تحفظ الجلسة: " + error.message);
      return;
    }

    if (completedSeconds >= timerMinutes * 60) {
      await updateXP(15);
      notify("جلسة تركيز مكتملة! حصلت على 15 XP");
    } else {
      notify("تم حفظ جلسة التركيز");
    }
  }

  async function stopTimer() {
    if (!running) {
      setSecondsLeft(timerMinutes * 60);
      return;
    }

    setRunning(false);
    const done = timerMinutes * 60 - secondsLeft;

    if (done > 0) await finishTimer(done);
    setSecondsLeft(timerMinutes * 60);
  }

  function changeTimer(value) {
    const number = Math.max(1, Math.min(180, Number(value) || 25));
    setTimerMinutes(number);
    if (!running) setSecondsLeft(number * 60);
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
  }

  const completedTasks = tasks.filter(x => x.done).length;
  const completedGoals = camps.reduce(
    (sum, camp) => sum + camp.goals.filter(g => g.done).length, 0
  );
  const allGoals = camps.reduce((sum, camp) => sum + camp.goals.length, 0);
  const today = new Date().toISOString().slice(0, 10);
  const upcomingEvents = events.filter(x => x.event_date >= today);

  if (loading) {
    return (
      <main data-theme={theme} dir="rtl" style={{
        minHeight: "100vh", background: "var(--bg)", color: "white",
        display: "grid", placeItems: "center", fontFamily: "Arial"
      }}>
        جاري تحميل +A...
      </main>
    );
  }

  if (!user) {
    return (
      <main data-theme={theme} dir="rtl" style={{
        minHeight: "100vh", background: "var(--bg)", color: "white",
        display: "grid", placeItems: "center", padding: 18,
        fontFamily: "Arial, sans-serif"
      }}>
        <section style={{ ...cardStyle, width: "100%", maxWidth: 420 }}>
          <h1 style={{ color: "var(--accent)", fontSize: 42, margin: 0 }}>+A</h1>
          <p style={muted}>Your Goals. Your Camp.</p>
          <h2>{authMode === "login" ? "أهلاً بعودتك" : "إنشاء حساب جديد"}</h2>

          {message && <p style={{ color: "var(--accent-soft)" }}>{message}</p>}

          <form onSubmit={handleAuth}>
            {authMode === "signup" && <>
              <label>الاسم الكامل</label>
              <input style={inputStyle} value={fullName}
                onChange={e => setFullName(e.target.value)} required />

              <label>اسم المستخدم</label>
              <input style={inputStyle} value={username}
                onChange={e => setUsername(e.target.value)} required />
            </>}

            <label>البريد الإلكتروني</label>
            <input style={inputStyle} type="email" value={email}
              onChange={e => setEmail(e.target.value)} required />

            <label>كلمة المرور</label>
            <input style={inputStyle} type="password" minLength={6}
              value={password} onChange={e => setPassword(e.target.value)} required />

            <button disabled={busy} style={{ ...buttonStyle, width: "100%" }}>
              {busy ? "جاري التنفيذ..." :
                authMode === "login" ? "تسجيل الدخول" : "إنشاء الحساب"}
            </button>
          </form>

          {authMode === "login" && (
            <button onClick={resetPassword} style={{
              background: "transparent", color: "var(--accent-soft)",
              border: 0, cursor: "pointer", marginTop: 14
            }}>
              نسيت كلمة المرور؟
            </button>
          )}

          <button onClick={() => {
            setAuthMode(authMode === "login" ? "signup" : "login");
            setMessage("");
          }} style={{
            display: "block", background: "transparent", color: "var(--accent)",
            border: 0, cursor: "pointer", marginTop: 18, width: "100%"
          }}>
            {authMode === "login" ? "ليس لديك حساب؟ أنشئ حسابًا" : "لديك حساب؟ سجل الدخول"}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main data-theme={theme} dir="rtl" style={{
      minHeight: "100vh",
      background: "var(--bg)",
      color: "var(--text)",
      fontFamily: "Arial, sans-serif",
      padding: "18px 12px 45px"
    }}>
      <div style={{ maxWidth: 1100, margin: "auto" }}>
        <header style={{
          display: "flex", alignItems: "center",
          justifyContent: "space-between", gap: 12,
          flexWrap: "wrap", marginBottom: 20
        }}>
          <div>
            <h1 style={{ color: "var(--accent)", fontSize: 34, margin: 0 }}>+A</h1>
            <small style={muted}>Your Goals. Your Camp.</small>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              style={{ ...buttonStyle, background: "var(--panel-2)", color: "var(--text)", border: "1px solid var(--border)" }}>
              {theme === "dark" ? "☀️ الوضع الفاتح" : "🌙 الوضع الداكن"}
            </button>
          </div>
          <div style={{ textAlign: "left" }}>
            <strong>{profileName || user.email}</strong>
            <div style={{ color: "var(--accent)", fontSize: 13 }}>
              المستوى {xpLevel} · {profile.xp} XP
            </div>
          </div>
        </header>

        {message && (
          <div style={{
            ...cardStyle, borderColor: "var(--accent-border)",
            color: "var(--accent-text)", padding: 13
          }}>
            {message}
            <button onClick={() => setMessage("")} style={{
              float: "left", background: "transparent",
              border: 0, color: "white", cursor: "pointer"
            }}>✕</button>
          </div>
        )}

        <nav style={{
          display: "flex", gap: 8, overflowX: "auto",
          padding: "5px 0 15px", marginBottom: 12
        }}>
          {initialTabs.map(item => (
            <button key={item} onClick={() => setTab(item)} style={{
              ...buttonStyle,
              whiteSpace: "nowrap",
              background: tab === item ? "var(--accent-strong)" : "var(--nav-idle)"
            }}>
              {item}
            </button>
          ))}
        </nav>

        {tab === "الرئيسية" && <>
          <section style={cardStyle}>
            <h2>أهلاً بيك في +A 👋</h2>
            <p style={muted}>ابدأ يومك بخطوة صغيرة نحو هدفك.</p>
            <div style={{
              background: "var(--track)", height: 10,
              borderRadius: 20, overflow: "hidden", margin: "15px 0 8px"
            }}>
              <div style={{
                height: "100%", width: xpProgress + "%",
                background: "var(--accent)", borderRadius: 20
              }} />
            </div>
            <small style={muted}>{xpProgress}/100 XP للمستوى التالي</small>
          </section>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))",
            gap: 12
          }}>
            {[
              ["كل المهام", tasks.length],
              ["المهام المكتملة", completedTasks],
              ["الكامبات", camps.length],
              ["الأهداف المكتملة", completedGoals + "/" + allGoals],
              ["الملاحظات", notes.length],
              ["المواعيد القادمة", upcomingEvents.length]
            ].map(([label, value]) => (
              <div key={label} style={cardStyle}>
                <div style={{ color: "var(--accent)", fontSize: 25, fontWeight: 800 }}>{value}</div>
                <div style={muted}>{label}</div>
              </div>
            ))}
          </div>

          <section style={cardStyle}>
            <h3>إنجاز المهام</h3>
            <div style={{
              height: 12, borderRadius: 20,
              background: "var(--track)", overflow: "hidden"
            }}>
              <div style={{
                height: "100%",
                width: (tasks.length ? completedTasks / tasks.length * 100 : 0) + "%",
                background: "var(--accent-strong)"
              }} />
            </div>
            <p style={muted}>
              {tasks.length ? Math.round(completedTasks / tasks.length * 100) : 0}% من مهامك مكتملة
            </p>
          </section>

          <section style={cardStyle}>
            <h3>المهام الأخيرة</h3>
            {tasks.slice(0, 5).map(item => (
              <div key={item.id} style={{
                display: "flex", gap: 10, alignItems: "center",
                padding: 9, borderBottom: "1px solid var(--border)"
              }}>
                <input type="checkbox" checked={item.done}
                  onChange={() => toggleTask(item)} />
                <span style={{
                  textDecoration: item.done ? "line-through" : "none",
                  color: item.done ? "var(--muted-strong)" : "white"
                }}>{item.name}</span>
              </div>
            ))}
            {!tasks.length && <p style={muted}>أضف أول مهمة من قسم المهام.</p>}
          </section>

          <section style={cardStyle}>
            <h3>أقرب موعد</h3>
            {upcomingEvents[0] ? (
              <>
                <strong>{upcomingEvents[0].title}</strong>
                <p style={muted}>{upcomingEvents[0].event_date}</p>
                <p style={{ color: "var(--accent)" }}>
                  {Math.ceil((new Date(upcomingEvents[0].event_date + "T00:00:00") - new Date(today + "T00:00:00")) / 86400000)} يوم متبقي
                </p>
              </>
            ) : <p style={muted}>لا توجد مواعيد قادمة.</p>}
          </section>
        </>}

        {tab === "المهام" && <>
          <section style={cardStyle}>
            <h2>مهامي</h2>
            <form onSubmit={addTask}>
              <input style={inputStyle} value={taskTitle}
                onChange={e => setTaskTitle(e.target.value)}
                placeholder="اكتب المهمة الجديدة..." />
              <button style={buttonStyle}>+ إضافة مهمة</button>
            </form>
          </section>

          <section style={cardStyle}>
            <h3>قائمة المهام ({tasks.length})</h3>
            {tasks.map(item => (
              <div key={item.id} style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "13px 0", borderBottom: "1px solid var(--border)"
              }}>
                <input type="checkbox" checked={item.done}
                  onChange={() => toggleTask(item)} />
                <span style={{
                  flex: 1,
                  textDecoration: item.done ? "line-through" : "none",
                  color: item.done ? "var(--muted-strong)" : "white"
                }}>{item.name}</span>
                <button onClick={() => deleteTask(item.id)}
                  style={{ ...buttonStyle, background: "var(--danger)" }}>حذف</button>
              </div>
            ))}
            {!tasks.length && <p style={muted}>لا توجد مهام حتى الآن.</p>}
          </section>
        </>}

        {tab === "الكامبات" && <>
          <section style={cardStyle}>
            <h2>إنشاء كامب جديد</h2>
            <form onSubmit={addCamp}>
              <label>اسم الكامب</label>
              <input style={inputStyle} value={campName}
                onChange={e => setCampName(e.target.value)}
                placeholder="مثال: كامب الإنجاز" />

              <label>المدة بالأيام</label>
              <input style={inputStyle} type="number" min="1"
                value={campDays} onChange={e => setCampDays(e.target.value)} />

              <label>الأهداف، كل هدف في سطر</label>
              <textarea style={{ ...inputStyle, minHeight: 110 }}
                value={campGoals} onChange={e => setCampGoals(e.target.value)}
                placeholder={"إنهاء الوحدة الأولى\nحل التدريبات\nمراجعة الدروس"} />

              <button style={buttonStyle}>إنشاء الكامب</button>
            </form>
          </section>

          <h2>كامباتي</h2>
          {camps.map(camp => {
            const done = camp.goals.filter(g => g.done).length;
            const total = camp.goals.length;
            const progress = total ? Math.round(done / total * 100) : 0;

            return (
              <section key={camp.id} style={cardStyle}>
                <div style={{
                  display: "flex", justifyContent: "space-between",
                  gap: 10, flexWrap: "wrap"
                }}>
                  <div>
                    <h3 style={{ margin: "0 0 8px" }}>{camp.name}</h3>
                    <p style={muted}>المدة: {camp.days} يوم · البداية: {camp.startDate}</p>
                  </div>
                  <button onClick={() => deleteCamp(camp.id)}
                    style={{ ...buttonStyle, background: "var(--danger)" }}>حذف</button>
                </div>

                <div style={{
                  height: 9, background: "var(--border)",
                  borderRadius: 20, overflow: "hidden"
                }}>
                  <div style={{
                    height: "100%", width: progress + "%",
                    background: "var(--accent-strong)"
                  }} />
                </div>
                <p style={muted}>{progress}% · {done} من {total} أهداف</p>

                {camp.goals.map(goal => (
                  <label key={goal.id} style={{
                    display: "flex", alignItems: "center",
                    gap: 10, padding: "9px 0"
                  }}>
                    <input type="checkbox" checked={goal.done}
                      onChange={() => toggleGoal(camp.id, goal)} />
                    <span style={{
                      textDecoration: goal.done ? "line-through" : "none",
                      color: goal.done ? "var(--muted-strong)" : "white"
                    }}>{goal.name}</span>
                  </label>
                ))}
              </section>
            );
          })}
          {!camps.length && <p style={muted}>أنشئ أول كامب وابدأ رحلتك.</p>}
        </>}

        {tab === "التركيز" && <>
          <section style={{ ...cardStyle, textAlign: "center", padding: 28 }}>
            <h2>مؤقت التركيز</h2>
            <p style={muted}>خصص وقتًا لهدف واحد وابدأ.</p>

            <select style={inputStyle} value={selectedCamp}
              onChange={e => setSelectedCamp(e.target.value)}>
              <option value="">اختر الكامب المرتبط بالجلسة</option>
              {camps.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>

            <label>مدة الجلسة بالدقائق</label>
            <input style={{ ...inputStyle, maxWidth: 160, textAlign: "center" }}
              type="number" min="1" max="180" value={timerMinutes}
              disabled={running}
              onChange={e => changeTimer(e.target.value)} />

            <div style={{
              fontSize: 64, fontWeight: 800,
              color: "var(--accent-soft)", margin: "22px 0"
            }}>
              {formatTime(secondsLeft)}
            </div>

            <div style={{
              display: "flex", justifyContent: "center",
              gap: 10, flexWrap: "wrap"
            }}>
              {!running ? (
                <button onClick={startTimer} style={buttonStyle}>ابدأ التركيز</button>
              ) : (
                <button onClick={() => setRunning(false)}
                  style={{ ...buttonStyle, background: "var(--warning)" }}>إيقاف مؤقت</button>
              )}
              <button onClick={stopTimer}
                style={{ ...buttonStyle, background: "var(--danger)" }}>إنهاء الجلسة</button>
              {!running && (
                <button onClick={() => setSecondsLeft(timerMinutes * 60)}
                  style={{ ...buttonStyle, background: "var(--secondary)" }}>إعادة ضبط</button>
              )}
            </div>
            <p style={muted}>الجلسة المكتملة تمنحك 15 XP.</p>
          </section>
        </>}

        {tab === "الملاحظات" && <>
          <section style={cardStyle}>
            <h2>{editingNote ? "تعديل الملاحظة" : "ملاحظة جديدة"}</h2>
            <form onSubmit={saveNote}>
              <label>العنوان</label>
              <input style={inputStyle} value={noteTitle}
                onChange={e => setNoteTitle(e.target.value)}
                placeholder="عنوان الملاحظة" />

              <label>المحتوى</label>
              <textarea style={{ ...inputStyle, minHeight: 150 }}
                value={noteContent}
                onChange={e => setNoteContent(e.target.value)}
                placeholder="اكتب أفكارك هنا..." />

              <button style={buttonStyle}>
                {editingNote ? "حفظ التعديلات" : "حفظ الملاحظة"}
              </button>
              {editingNote && (
                <button type="button" onClick={() => {
                  setEditingNote(null);
                  setNoteTitle("");
                  setNoteContent("");
                }} style={{ ...buttonStyle, background: "var(--secondary)", marginRight: 8 }}>
                  إلغاء
                </button>
              )}
            </form>
          </section>

          <h2>ملاحظاتي</h2>
          {notes.map(note => (
            <section key={note.id} style={cardStyle}>
              <h3>{note.title || "ملاحظة بدون عنوان"}</h3>
              <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.8 }}>{note.content}</p>
              <small style={muted}>{new Date(note.updated_at).toLocaleString("ar-EG")}</small>
              <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
                <button onClick={() => editNote(note)} style={buttonStyle}>تعديل</button>
                <button onClick={() => deleteNote(note.id)}
                  style={{ ...buttonStyle, background: "var(--danger)" }}>حذف</button>
              </div>
            </section>
          ))}
          {!notes.length && <p style={muted}>لا توجد ملاحظات محفوظة.</p>}
        </>}

        {tab === "التقويم" && <>
          <section style={cardStyle}>
            <h2>التقويم والمواعيد</h2>
            <form onSubmit={addEvent}>
              <label>اسم الموعد أو الهدف</label>
              <input style={inputStyle} value={eventTitle}
                onChange={e => setEventTitle(e.target.value)}
                placeholder="مثال: موعد الاختبار" />

              <label>التاريخ</label>
              <input style={inputStyle} type="date" value={eventDate}
                onChange={e => setEventDate(e.target.value)} />

              <button style={buttonStyle}>إضافة موعد</button>
            </form>
          </section>

          <section style={cardStyle}>
            <h3>المواعيد القادمة</h3>
            {upcomingEvents.map(event => {
              const days = Math.ceil(
                (new Date(event.event_date + "T00:00:00") -
                  new Date(today + "T00:00:00")) / 86400000
              );

              return (
                <div key={event.id} style={{
                  padding: 13, borderBottom: "1px solid var(--border)"
                }}>
                  <strong>{event.title}</strong>
                  <p style={muted}>{event.event_date}</p>
                  <p style={{ color: "var(--accent)" }}>
                    {days === 0 ? "اليوم" : "متبقي " + days + " يوم"}
                  </p>
                  <button onClick={() => deleteEvent(event.id)}
                    style={{ ...buttonStyle, background: "var(--danger)" }}>حذف الموعد</button>
                </div>
              );
            })}
            {!upcomingEvents.length && <p style={muted}>لا توجد مواعيد قادمة.</p>}
          </section>

          <section style={cardStyle}>
            <h3>مواعيد سابقة</h3>
            {events.filter(x => x.event_date < today).map(event => (
              <div key={event.id} style={{
                display: "flex", justifyContent: "space-between",
                gap: 10, padding: 10, borderBottom: "1px solid var(--border)"
              }}>
                <span>{event.title} · {event.event_date}</span>
                <button onClick={() => deleteEvent(event.id)}
                  style={{ ...buttonStyle, background: "var(--danger)" }}>حذف</button>
              </div>
            ))}
          </section>
        </>}

        {tab === "حسابي" && <>
          <section style={cardStyle}>
            <h2>ملفي الشخصي</h2>
            <p><span style={muted}>الاسم: </span>{profileName || "غير محدد"}</p>
            <p><span style={muted}>البريد: </span>{user.email}</p>
            <p><span style={muted}>المستوى: </span>{xpLevel}</p>
            <p><span style={muted}>إجمالي XP: </span>{profile.xp}</p>
            <div style={{
              height: 12, background: "var(--border)",
              borderRadius: 20, overflow: "hidden"
            }}>
              <div style={{
                height: "100%", width: xpProgress + "%",
                background: "var(--accent-strong)"
              }} />
            </div>
            <p style={muted}>{xpProgress}/100 XP للمستوى التالي</p>
          </section>

          <section style={cardStyle}>
            <h3>كيف تجمع XP؟</h3>
            <p>إنجاز مهمة: +10 XP</p>
            <p>إنجاز هدف كامب: +5 XP</p>
            <p>جلسة تركيز مكتملة: +15 XP</p>
          </section>

          <button onClick={logout}
            style={{ ...buttonStyle, background: "var(--danger)" }}>
            تسجيل الخروج
          </button>
        </>}

        <footer style={{
          textAlign: "center", color: "var(--muted-strong)",
          padding: "30px 0 10px"
        }}>
          +A · Your Goals. Your Camp.
        </footer>
      </div>
    </main>
  );
}
