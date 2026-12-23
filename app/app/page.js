"use client";

import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase";

export default function Home() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [identifier, setIdentifier] = useState("");

  const [page, setPage] = useState("الرئيسية");
  const [tasks, setTasks] = useState([]);
  const [task, setTask] = useState("");
  const [camps, setCamps] = useState([]);
  const [campName, setCampName] = useState("");
  const [campDays, setCampDays] = useState(7);
  const [campGoals, setCampGoals] = useState("");
  const [goalInputs, setGoalInputs] = useState({});

  const [timerMinutes, setTimerMinutes] = useState(25);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [seconds, setSeconds] = useState(1500);
  const [running, setRunning] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(0);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setUser(data.session?.user ?? null);
        setLoading(false);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!running || !user) return;

    const timer = setInterval(() => {
      setSeconds(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setRunning(false);
          setTimeout(() => alert("أحسنت! انتهت جلسة التركيز 🎉"), 100);
          return 0;
        }
        return prev - 1;
      });

      setFocusSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [running, user]);

  async function handleRegister(e) {
    e.preventDefault();
    setMessage("");

    if (password.length < 6) {
      setMessage("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    setBusy(true);

    try {
      const cleanUsername = username.trim().toLowerCase();

      const { data: existing, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", cleanUsername)
        .maybeSingle();

      if (checkError) throw checkError;
      if (existing) throw new Error("اسم المستخدم مستخدم بالفعل");

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: name.trim(),
            username: cleanUsername
          }
        }
      });

      if (error) throw error;

      if (data.session) {
        setUser(data.session.user);
        setMessage("تم إنشاء الحساب بنجاح");
      } else {
        setMessage("تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيده ثم سجّل الدخول.");
        setMode("login");
      }
    } catch (error) {
      setMessage(error.message || "حدث خطأ أثناء إنشاء الحساب");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setMessage("");
    setBusy(true);

    try {
      if (!identifier.includes("@")) {
        throw new Error("استخدم بريدك الإلكتروني لتسجيل الدخول حاليًا");
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: identifier.trim().toLowerCase(),
        password
      });

      if (error) throw error;

      setUser(data.user);
      setPassword("");
    } catch (error) {
      setMessage(error.message || "تعذر تسجيل الدخول");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setRunning(false);
    const { error } = await supabase.auth.signOut();

    if (error) {
      alert(error.message);
    } else {
      setUser(null);
      setTasks([]);
      setCamps([]);
      setFocusSeconds(0);
    }
  }

  const completed = tasks.filter(t => t.done).length;
  const xp = completed * 10;
  const totalFocusMinutes = Math.floor(focusSeconds / 60);

  function addTask() {
    if (!task.trim()) return;
    setTasks(prev => [
      ...prev,
      { id: Date.now(), name: task, done: false }
    ]);
    setTask("");
  }

  function addCamp() {
    if (!campName.trim() || Number(campDays) < 1) return;

    const goals = campGoals
      .split("\n")
      .map(g => g.trim())
      .filter(Boolean)
      .map((g, i) => ({
        id: Date.now() + i,
        name: g,
        done: false
      }));

    setCamps(prev => [
      ...prev,
      {
        id: Date.now(),
        name: campName,
        days: Number(campDays),
        createdAt: Date.now(),
        goals
      }
    ]);

    setCampName("");
    setCampDays(7);
    setCampGoals("");
    alert("تم إنشاء الكامب بنجاح 🏕️");
  }

  function addGoal(campId) {
    const goalName = goalInputs[campId]?.trim();
    if (!goalName) return;

    setCamps(prev => prev.map(c =>
      c.id === campId
        ? {
            ...c,
            goals: [
              ...c.goals,
              { id: Date.now(), name: goalName, done: false }
            ]
          }
        : c
    ));

    setGoalInputs(prev => ({ ...prev, [campId]: "" }));
  }

  function toggleGoal(campId, goalId) {
    setCamps(prev => prev.map(c =>
      c.id === campId
        ? {
            ...c,
            goals: c.goals.map(g =>
              g.id === goalId ? { ...g, done: !g.done } : g
            )
          }
        : c
    ));
  }

  function formatTime() {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function chooseTime(minutes) {
    setRunning(false);
    setTimerMinutes(minutes);
    setSeconds(minutes * 60);
  }

  function applyCustomTime() {
    const value = Number(customMinutes);

    if (!Number.isInteger(value) || value < 1 || value > 240) {
      alert("اختار مدة من دقيقة إلى 240 دقيقة");
      return;
    }

    chooseTime(value);
  }

  function resetTimer() {
    setRunning(false);
    setSeconds(timerMinutes * 60);
  }

  if (loading) {
    return <main dir="rtl" className="content">جاري التحميل...</main>;
  }

  if (!user) {
    return (
      <main
        dir="rtl"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 20
        }}
      >
        <section className="section" style={{ width: "100%", maxWidth: 440 }}>
          <h1 style={{ color: "#9b7bff", fontSize: 42, textAlign: "center" }}>
            +A
          </h1>

          <p className="muted" style={{ textAlign: "center" }}>
            YOUR GOALS. YOUR CAMP.
          </p>

          <h2>{mode === "register" ? "إنشاء حساب جديد" : "أهلاً بعودتك"}</h2>

          <form onSubmit={mode === "register" ? handleRegister : handleLogin}>
            {mode === "register" && (
              <>
                <input
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="الاسم الكامل"
                />

                <input
                  required
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="اسم المستخدم"
                />

                <input
                  required
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="البريد الإلكتروني"
                />
              </>
            )}

            {mode === "login" && (
              <input
                required
                value={identifier}
                onChange={e => setIdentifier(e.target.value)}
                placeholder="البريد الإلكتروني"
              />
            )}

            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="كلمة المرور"
            />

            {message && (
              <p style={{ color: "#c4a7ff", lineHeight: 1.7 }}>
                {message}
              </p>
            )}

            <button className="primary" type="submit" disabled={busy} style={{ width: "100%" }}>
              {busy
                ? "انتظر..."
                : mode === "register"
                  ? "إنشاء الحساب"
                  : "تسجيل الدخول"}
            </button>
          </form>

          <p style={{ marginTop: 20 }}>
            {mode === "register" ? "لديك حساب بالفعل؟" : "ليس لديك حساب؟"}
            <button
              onClick={() => {
                setMode(mode === "register" ? "login" : "register");
                setMessage("");
              }}
              style={{
                background: "none",
                border: 0,
                color: "#9b7bff",
                marginRight: 8
              }}
            >
              {mode === "register" ? "تسجيل الدخول" : "إنشاء حساب"}
            </button>
          </p>
        </section>
      </main>
    );
  }

  return (
    <div className="app" dir="rtl">
      <aside className="sidebar">
        <div className="logo">+A</div>
        <div className="tagline">YOUR GOALS. YOUR CAMP.</div>

        {["الرئيسية", "المهام", "التركيز", "الكامبات", "الإحصائيات"].map(item => (
          <button
            key={item}
            className={`nav-item ${page === item ? "active" : ""}`}
            onClick={() => setPage(item)}
          >
            {item}
          </button>
        ))}

        <button className="nav-item" onClick={handleLogout}>
          تسجيل الخروج
        </button>
      </aside>

      <main className="content">
        <header className="welcome">
          <h1>أهلاً بك في +A 👋</h1>
          <p className="muted">
            {user.email} — كل يوم فرصة جديدة لإنجاز أهدافك.
          </p>
        </header>

        {page === "الرئيسية" && (
          <>
            <div className="cards">
              <div className="card">
                <p className="muted">إجمالي المهام</p>
                <h2>{tasks.length}</h2>
              </div>
              <div className="card">
                <p className="muted">المهام المكتملة</p>
                <h2>{completed}</h2>
              </div>
              <div className="card">
                <p className="muted">نقاط XP</p>
                <h2>{xp}</h2>
              </div>
            </div>

            <div className="section">
              <h2>ابدأ رحلتك</h2>
              <p className="muted">نظّم وقتك وأنجز أهدافك وارتقِ بمستواك.</p>
              <button className="primary" onClick={() => setPage("المهام")}>
                أضف مهمة
              </button>
            </div>
          </>
        )}

        {page === "المهام" && (
          <div className="section">
            <h2>مهامي اليومية</h2>
            <input
              value={task}
              onChange={e => setTask(e.target.value)}
              placeholder="اكتب مهمة جديدة..."
            />
            <button className="primary" onClick={addTask}>إضافة المهمة</button>

            {tasks.map(t => (
              <div key={t.id} className="card" style={{ marginTop: 12 }}>
                <label>
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() => setTasks(prev =>
                      prev.map(x => x.id === t.id ? { ...x, done: !x.done } : x)
                    )}
                    style={{ width: "auto", marginLeft: 10 }}
                  />
                  <span style={{ textDecoration: t.done ? "line-through" : "none" }}>
                    {t.name}
                  </span>
                </label>
                <button onClick={() => setTasks(prev => prev.filter(x => x.id !== t.id))}>
                  حذف
                </button>
              </div>
            ))}
          </div>
        )}

        {page === "التركيز" && (
          <div className="section">
            <h2>مساحة التركيز ⏱️</h2>
            <h1 style={{ fontSize: 65, textAlign: "center" }}>{formatTime()}</h1>
            <p className="muted" style={{ textAlign: "center" }}>اختر مدة جلسة التركيز</p>

            <div className="cards">
              {[25, 45, 60, 90].map(n => (
                <button
                  key={n}
                  className={timerMinutes === n ? "primary" : "card"}
                  onClick={() => chooseTime(n)}
                  disabled={running}
                >
                  {n} دقيقة
                </button>
              ))}
            </div>

            <input
              type="number"
              min="1"
              max="240"
              value={customMinutes}
              onChange={e => setCustomMinutes(e.target.value)}
              disabled={running}
              placeholder="مدة مخصصة بالدقائق"
            />
            <button className="primary" onClick={applyCustomTime} disabled={running}>
              تطبيق المدة
            </button>

            <div style={{ marginTop: 20 }}>
              <button className="primary" onClick={() => setRunning(true)} disabled={running || seconds === 0}>
                تشغيل
              </button>
              <button onClick={() => setRunning(false)} disabled={!running} style={{ marginRight: 10 }}>
                إيقاف مؤقت
              </button>
              <button onClick={resetTimer} style={{ marginRight: 10 }}>
                إعادة ضبط
              </button>
            </div>

            <div className="card" style={{ marginTop: 20 }}>
              <p>إجمالي وقت التركيز</p>
              <h2>{totalFocusMinutes} دقيقة</h2>
            </div>
          </div>
        )}

        {page === "الكامبات" && (
          <div className="section">
            <h2>🏕️ كامباتي</h2>
            <p className="muted">أنشئ كامب وحدد أهدافك وتابع تقدمك.</p>

            <input
              value={campName}
              onChange={e => setCampName(e.target.value)}
              placeholder="اسم الكامب..."
            />

            <p>مدة الكامب بالأيام</p>
            <input
              type="number"
              min="1"
              max="365"
              value={campDays}
              onChange={e => setCampDays(e.target.value)}
            />

            <p>أهداف الكامب (كل هدف في سطر)</p>
            <textarea
              value={campGoals}
              onChange={e => setCampGoals(e.target.value)}
              placeholder={"إنهاء المهام\nمراجعة الدروس\nتحقيق أهدافي"}
              rows={5}
              style={{ width: "100%", padding: 12, borderRadius: 10, marginBottom: 12 }}
            />

            <button className="primary" onClick={addCamp}>إنشاء الكامب</button>

            {camps.map(c => {
              const done = c.goals.filter(g => g.done).length;
              const total = c.goals.length;
              const progress = total ? Math.round(done / total * 100) : 0;
              const endDate = c.createdAt + c.days * 86400000;
              const remaining = Math.max(0, Math.ceil((endDate - Date.now()) / 86400000));

              return (
                <div className="card" key={c.id} style={{ marginTop: 20 }}>
                  <h2>{c.name}</h2>
                  <p className="muted">مدة الكامب: {c.days} يوم</p>
                  <p className="muted">الأيام المتبقية: {remaining}</p>
                  <h3>التقدم: {progress}%</h3>

                  <div style={{ height: 10, background: "#282e40", borderRadius: 20, overflow: "hidden" }}>
                    <div style={{ width: `${progress}%`, height: "100%", background: "#22c55e" }} />
                  </div>

                  <h3 style={{ marginTop: 20 }}>أهداف الكامب</h3>

                  {c.goals.map(g => (
                    <div key={g.id} style={{ padding: 8 }}>
                      <label>
                        <input
                          type="checkbox"
                          checked={g.done}
                          onChange={() => toggleGoal(c.id, g.id)}
                          style={{ width: "auto", marginLeft: 10 }}
                        />
                        <span style={{ textDecoration: g.done ? "line-through" : "none" }}>
                          {g.name}
                        </span>
                      </label>
                    </div>
                  ))}

                  <input
                    value={goalInputs[c.id] || ""}
                    onChange={e => setGoalInputs(prev => ({ ...prev, [c.id]: e.target.value }))}
                    placeholder="أضف هدفًا جديدًا..."
                  />

                  <button className="primary" onClick={() => addGoal(c.id)}>إضافة هدف</button>
                  <button
                    onClick={() => {
                      if (confirm("هل تريد حذف هذا الكامب؟")) {
                        setCamps(prev => prev.filter(x => x.id !== c.id));
                      }
                    }}
                    style={{ marginRight: 10 }}
                  >
                    حذف الكامب
                  </button>
                </div>
              );
            })}

            {camps.length === 0 && (
              <p className="muted" style={{ marginTop: 20 }}>لم تنشئ أي كامب بعد.</p>
            )}
          </div>
        )}

        {page === "الإحصائيات" && (
          <div className="section">
            <h2>إحصائياتي 📊</h2>
            <p>إجمالي المهام: {tasks.length}</p>
            <p>المهام المكتملة: {completed}</p>
            <p>نسبة الإنجاز: {tasks.length ? Math.round(completed / tasks.length * 100) : 0}%</p>
            <p>XP: {xp}</p>
            <p>عدد الكامبات: {camps.length}</p>
            <p>
              الأهداف المكتملة داخل الكامبات:{" "}
              {camps.reduce((sum, c) => sum + c.goals.filter(g => g.done).length, 0)}
            </p>
            <p>وقت التركيز: {totalFocusMinutes} دقيقة</p>
          </div>
        )}
      </main>
    </div>
  );
}
