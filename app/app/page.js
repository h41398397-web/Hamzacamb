
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

const style = {
  page: {
    minHeight: "100vh",
    background: "#0b0d16",
    color: "#f4f3fa",
    fontFamily: "Arial, sans-serif",
    padding: 20,
    boxSizing: "border-box"
  },
  panel: {
    background: "#151827",
    border: "1px solid #292d42",
    borderRadius: 18,
    padding: 22,
    marginBottom: 18
  },
  input: {
    display: "block",
    width: "100%",
    boxSizing: "border-box",
    padding: 14,
    margin: "12px 0",
    borderRadius: 10,
    border: "1px solid #343950",
    background: "#0e1220",
    color: "white",
    fontSize: 15
  },
  button: {
    padding: "12px 18px",
    borderRadius: 10,
    border: 0,
    background: "#9675ff",
    color: "white",
    fontWeight: "bold",
    cursor: "pointer",
    margin: 4
  },
  secondary: {
    padding: "11px 16px",
    borderRadius: 10,
    border: "1px solid #343950",
    background: "#20253a",
    color: "white",
    cursor: "pointer",
    margin: 4
  }
};

export default function Home() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState("login");
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [page, setPage] = useState("الرئيسية");
  const [tasks, setTasks] = useState([]);
  const [task, setTask] = useState("");
  const [camps, setCamps] = useState([]);
  const [campName, setCampName] = useState("");
  const [campDays, setCampDays] = useState("7");
  const [campGoals, setCampGoals] = useState("");
  const [goalInputs, setGoalInputs] = useState({});

  const [minutes, setMinutes] = useState(25);
  const [seconds, setSeconds] = useState(1500);
  const [running, setRunning] = useState(false);

  // فحص جلسة المستخدم
  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (active) setUser(data.session?.user ?? null);
      } catch (error) {
        if (active) setMessage(error.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    init();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (active) setUser(session?.user ?? null);
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  // مؤقت التركيز
  useEffect(() => {
    if (!running) return;

    const timer = setInterval(() => {
      setSeconds(value => Math.max(0, value - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    if (seconds === 0 && running) {
      setRunning(false);
      setMessage("أحسنت! انتهت جلسة التركيز.");
    }
  }, [seconds, running]);

  // تحميل بيانات المستخدم
  async function loadData(currentUser) {
    if (!currentUser) return;

    try {
      const [taskResult, campResult, goalResult] = await Promise.all([
        supabase.from("tasks").select("*")
          .eq("user_id", currentUser.id),
        supabase.from("camps").select("*")
          .eq("user_id", currentUser.id),
        supabase.from("camp_goals").select("*")
          .eq("user_id", currentUser.id)
      ]);

      if (taskResult.error) throw taskResult.error;
      if (campResult.error) throw campResult.error;
      if (goalResult.error) throw goalResult.error;

      setTasks((taskResult.data || []).map(item => ({
        id: item.id,
        name: item.title,
        done: item.completed
      })));

      setCamps((campResult.data || []).map(camp => ({
        id: camp.id,
        name: camp.name,
        days: camp.duration,
        startDate: camp.start_date,
        goals: (goalResult.data || [])
          .filter(goal => goal.camp_id === camp.id)
          .map(goal => ({
            id: goal.id,
            name: goal.title,
            done: goal.completed
          }))
      })));
    } catch (error) {
      setMessage("تعذر تحميل البيانات: " + error.message);
    }
  }

  useEffect(() => {
    if (user) {
      loadData(user);
    } else {
      setTasks([]);
      setCamps([]);
    }
  }, [user]);

  // إنشاء حساب
  async function register(e) {
    e.preventDefault();
    setMessage("");

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      setMessage("اسم المستخدم يجب أن يكون 3 إلى 20 حرفًا إنجليزيًا أو رقمًا أو _");
      return;
    }

    if (password.length < 6) {
      setMessage("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    setBusy(true);

    try {
      const { data: existing, error: checkError } = await supabase
        .from("profiles")
        .select("id")
        .eq("username", cleanUsername)
        .maybeSingle();

      if (checkError) throw checkError;
      if (existing) throw new Error("اسم المستخدم مستخدم بالفعل");

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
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
        setUser(data.user);
        setMessage("تم إنشاء الحساب بنجاح");
      } else {
        setMode("login");
        setMessage("تم إنشاء الحساب. افتح بريدك الإلكتروني وأكد الحساب أولًا.");
      }
    } catch (error) {
      setMessage(error.message || "تعذر إنشاء الحساب");
    } finally {
      setBusy(false);
    }
  }

  // تسجيل الدخول
  async function login(e) {
    e.preventDefault();
    setMessage("");
    setBusy(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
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

  // استعادة كلمة المرور
  async function resetPassword() {
    if (!email.trim()) {
      setMessage("اكتب بريدك الإلكتروني أولًا");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        { redirectTo: window.location.origin }
      );

      if (error) throw error;
      setMessage("لو كان البريد مسجلًا، ستصلك رسالة لاستعادة كلمة المرور.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  // تسجيل الخروج
  async function logout() {
    setRunning(false);

    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
    } else {
      setUser(null);
      setTasks([]);
      setCamps([]);
      setPage("الرئيسية");
    }
  }

  // إضافة مهمة
  async function addTask() {
    if (!task.trim()) return;

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        user_id: user.id,
        title: task.trim(),
        completed: false
      })
      .select()
      .single();

    if (error) {
      setMessage(error.message);
      return;
    }

    setTasks(old => [...old, {
      id: data.id,
      name: data.title,
      done: data.completed
    }]);

    setTask("");
  }

  // إنجاز أو إلغاء إنجاز مهمة
  async function toggleTask(item) {
    const { error } = await supabase
      .from("tasks")
      .update({ completed: !item.done })
      .eq("id", item.id)
      .eq("user_id", user.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setTasks(old => old.map(t =>
      t.id === item.id ? { ...t, done: !item.done } : t
    ));
  }

  // حذف مهمة
  async function deleteTask(id) {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setTasks(old => old.filter(t => t.id !== id));
  }

  // إنشاء كامب
  async function addCamp() {
    if (!campName.trim() || Number(campDays) < 1) {
      setMessage("اكتب اسم الكامب ومدة صحيحة");
      return;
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

    if (error) {
      setMessage(error.message);
      return;
    }

    const goalNames = campGoals.split("\n")
      .map(value => value.trim())
      .filter(Boolean);

    let savedGoals = [];

    if (goalNames.length) {
      const { data, error: goalError } = await supabase
        .from("camp_goals")
        .insert(goalNames.map(title => ({
          user_id: user.id,
          camp_id: camp.id,
          title,
          completed: false
        })))
        .select();

      if (goalError) {
        setMessage("تم إنشاء الكامب لكن تعذر حفظ الأهداف: " + goalError.message);
      } else {
        savedGoals = (data || []).map(g => ({
          id: g.id,
          name: g.title,
          done: g.completed
        }));
      }
    }

    setCamps(old => [{
      id: camp.id,
      name: camp.name,
      days: camp.duration,
      startDate: camp.start_date,
      goals: savedGoals
    }, ...old]);

    setCampName("");
    setCampDays("7");
    setCampGoals("");
  }

  // إضافة هدف
  async function addGoal(campId) {
    const title = (goalInputs[campId] || "").trim();
    if (!title) return;

    const { data, error } = await supabase
      .from("camp_goals")
      .insert({
        user_id: user.id,
        camp_id: campId,
        title,
        completed: false
      })
      .select()
      .single();

    if (error) {
      setMessage(error.message);
      return;
    }

    setCamps(old => old.map(camp =>
      camp.id === campId
        ? {
            ...camp,
            goals: [...camp.goals, {
              id: data.id,
              name: data.title,
              done: data.completed
            }]
          }
        : camp
    ));

    setGoalInputs(old => ({ ...old, [campId]: "" }));
  }

  // تغيير حالة هدف
  async function toggleGoal(campId, goal) {
    const { error } = await supabase
      .from("camp_goals")
      .update({ completed: !goal.done })
      .eq("id", goal.id)
      .eq("user_id", user.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setCamps(old => old.map(camp =>
      camp.id === campId
        ? {
            ...camp,
            goals: camp.goals.map(g =>
              g.id === goal.id ? { ...g, done: !goal.done } : g
            )
          }
        : camp
    ));
  }

  // حذف كامب
  async function deleteCamp(id) {
    if (!confirm("هل تريد حذف هذا الكامب؟")) return;

    const { error: goalError } = await supabase
      .from("camp_goals")
      .delete()
      .eq("camp_id", id)
      .eq("user_id", user.id);

    if (goalError) {
      setMessage(goalError.message);
      return;
    }

    const { error } = await supabase
      .from("camps")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setCamps(old => old.filter(c => c.id !== id));
  }

  function chooseTime(value) {
    setRunning(false);
    setMinutes(value);
    setSeconds(value * 60);
  }

  function formatTime() {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  const completed = tasks.filter(t => t.done).length;
  const xp = completed * 10;
  const totalGoals = camps.reduce((sum, c) => sum + c.goals.length, 0);
  const completedGoals = camps.reduce(
    (sum, c) => sum + c.goals.filter(g => g.done).length, 0
  );

  // شاشة التحميل
  if (loading) {
    return (
      <main style={{ ...style.page, display: "grid", placeItems: "center" }}>
        <h2 style={{ color: "#a78bfa" }}>+A</h2>
        <p>جاري التحميل...</p>
      </main>
    );
  }

  // واجهة الحسابات
  if (!user) {
    return (
      <main dir="rtl" style={{
        ...style.page,
        display: "grid",
        placeItems: "center",
        padding: 18
      }}>
        <section style={{
          ...style.panel,
          width: "100%",
          maxWidth: 440,
          boxSizing: "border-box",
          padding: 30
        }}>
          <h1 style={{
            textAlign: "center",
            fontSize: 55,
            color: "#a78bfa",
            margin: "5px 0"
          }}>+A</h1>

          <p style={{
            textAlign: "center",
            color: "#a5a8bd",
            letterSpacing: 2,
            fontSize: 12
          }}>YOUR GOALS. YOUR CAMP.</p>

          <div style={{
            display: "flex",
            background: "#0e1220",
            borderRadius: 12,
            padding: 5,
            margin: "25px 0"
          }}>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setMessage("");
              }}
              style={{
                ...style.secondary,
                flex: 1,
                background: mode === "login" ? "#9675ff" : "transparent"
              }}
            >تسجيل الدخول</button>

            <button
              type="button"
              onClick={() => {
                setMode("register");
                setMessage("");
              }}
              style={{
                ...style.secondary,
                flex: 1,
                background: mode === "register" ? "#9675ff" : "transparent"
              }}
            >حساب جديد</button>
          </div>

          <h2 style={{ marginBottom: 8 }}>
            {mode === "login" ? "أهلاً بعودتك 👋" : "انضم إلى +A"}
          </h2>

          <p style={{ color: "#a5a8bd", fontSize: 14 }}>
            {mode === "login"
              ? "سجّل الدخول وتابع أهدافك."
              : "أنشئ حسابك وابدأ رحلتك."}
          </p>

          <form onSubmit={mode === "login" ? login : register}>
            {mode === "register" && (
              <>
                <label>الاسم الكامل</label>
                <input
                  style={style.input}
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="اكتب اسمك"
                  required
                />

                <label>اسم المستخدم</label>
                <input
                  style={style.input}
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="مثال: hamza_123"
                  required
                  autoComplete="username"
                />
              </>
            )}

            <label>البريد الإلكتروني</label>
            <input
              style={style.input}
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="example@email.com"
              required
              autoComplete="email"
            />

            <label>كلمة المرور</label>
            <div style={{ position: "relative" }}>
              <input
                style={{ ...style.input, paddingLeft: 65 }}
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="كلمة المرور"
                required
                minLength={6}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
              />

              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                style={{
                  position: "absolute",
                  left: 8,
                  top: 17,
                  border: 0,
                  background: "transparent",
                  color: "#b9a8ff",
                  cursor: "pointer"
                }}
              >{showPassword ? "إخفاء" : "إظهار"}</button>
            </div>

            {mode === "login" && (
              <button
                type="button"
                onClick={resetPassword}
                disabled={busy}
                style={{
                  border: 0,
                  background: "transparent",
                  color: "#b9a8ff",
                  cursor: "pointer",
                  padding: 5
                }}
              >نسيت كلمة المرور؟</button>
            )}

            {message && (
              <p style={{
                background: "#242039",
                borderRadius: 9,
                padding: 12,
                color: "#d5c9ff",
                lineHeight: 1.7,
                fontSize: 14
              }}>{message}</p>
            )}

            <button
              type="submit"
              disabled={busy}
              style={{
                ...style.button,
                width: "100%",
                margin: "18px 0 8px",
                padding: 15,
                opacity: busy ? 0.6 : 1
              }}
            >
              {busy
                ? "يرجى الانتظار..."
                : mode === "login"
                  ? "تسجيل الدخول"
                  : "إنشاء الحساب"}
            </button>
          </form>

          <p style={{
            color: "#85899e",
            textAlign: "center",
            fontSize: 12,
            marginTop: 22
          }}>+ A — YOUR GOALS. YOUR CAMP.</p>
        </section>
      </main>
    );
  }

  // التطبيق بعد تسجيل الدخول
  return (
    <div dir="rtl" style={style.page}>
      <header style={{
        ...style.panel,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12
      }}>
        <div>
          <h1 style={{ color: "#a78bfa", margin: 0 }}>+A</h1>
          <small style={{ color: "#999db2" }}>YOUR GOALS. YOUR CAMP.</small>
        </div>
        <button style={style.secondary} onClick={logout}>تسجيل الخروج</button>
      </header>

      <nav style={{
        display: "flex",
        flexWrap: "wrap",
        gap: 7,
        marginBottom: 20
      }}>
        {["الرئيسية", "المهام", "التركيز", "الكامبات", "الإحصائيات"].map(item => (
          <button
            key={item}
            onClick={() => setPage(item)}
            style={{
              ...style.secondary,
              background: page === item ? "#9675ff" : "#20253a"
            }}
          >{item}</button>
        ))}
      </nav>

      {message && (
        <div style={{
          ...style.panel,
          color: "#d5c9ff",
          lineHeight: 1.7
        }}>
          {message}
          <button
            onClick={() => setMessage("")}
            style={style.secondary}
          >إغلاق</button>
        </div>
      )}

      {page === "الرئيسية" && (
        <>
          <section style={style.panel}>
            <h2>أهلاً بك 👋</h2>
            <p style={{ color: "#a5a8bd" }}>
              {user.email}
            </p>
            <p>كل يوم فرصة جديدة لإنجاز أهدافك.</p>
          </section>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))",
            gap: 12
          }}>
            {[
              ["إجمالي المهام", tasks.length],
              ["المهام المكتملة", completed],
              ["XP", xp],
              ["الكامبات", camps.length]
            ].map(([label, value]) => (
              <div key={label} style={style.panel}>
                <p style={{ color: "#a5a8bd" }}>{label}</p>
                <h2 style={{ color: "#b9a8ff" }}>{value}</h2>
              </div>
            ))}
          </div>

          <section style={style.panel}>
            <h2>ابدأ رحلتك</h2>
            <p style={{ color: "#a5a8bd" }}>
              نظم وقتك وأنجز أهدافك وارتقِ بمستواك.
            </p>
            <button style={style.button} onClick={() => setPage("المهام")}>
              أضف مهمة
            </button>
            <button style={style.secondary} onClick={() => setPage("الكامبات")}>
              أنشئ كامب
            </button>
          </section>
        </>
      )}

      {page === "المهام" && (
        <section style={style.panel}>
          <h2>مهامي اليومية</h2>
          <input
            style={style.input}
            value={task}
            onChange={e => setTask(e.target.value)}
            placeholder="اكتب مهمة جديدة..."
          />
          <button style={style.button} onClick={addTask}>إضافة المهمة</button>

          {tasks.map(item => (
            <div key={item.id} style={{
              ...style.panel,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              flexWrap: "wrap"
            }}>
              <label style={{ flex: 1 }}>
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => toggleTask(item)}
                  style={{ marginLeft: 10 }}
                />
                <span style={{
                  textDecoration: item.done ? "line-through" : "none"
                }}>{item.name}</span>
              </label>
              <button style={style.secondary} onClick={() => deleteTask(item.id)}>
                حذف
              </button>
            </div>
          ))}

          {tasks.length === 0 && <p style={{ color: "#999db2" }}>لا توجد مهام بعد.</p>}
        </section>
      )}

      {page === "التركيز" && (
        <section style={style.panel}>
          <h2>مساحة التركيز ⏱️</h2>
          <h1 style={{
            textAlign: "center",
            fontSize: 65,
            color: "#b9a8ff"
          }}>{formatTime()}</h1>

          <p style={{ textAlign: "center", color: "#a5a8bd" }}>
            اختر مدة جلسة التركيز
          </p>

          <div style={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap"
          }}>
            {[25, 45, 60, 90].map(value => (
              <button
                key={value}
                style={{
                  ...style.secondary,
                  background: minutes === value ? "#9675ff" : "#20253a"
                }}
                disabled={running}
                onClick={() => chooseTime(value)}
              >{value} دقيقة</button>
            ))}
          </div>

          <div style={{ textAlign: "center", marginTop: 20 }}>
            <button
              style={style.button}
              disabled={running || seconds === 0}
              onClick={() => setRunning(true)}
            >تشغيل</button>
            <button
              style={style.secondary}
              disabled={!running}
              onClick={() => setRunning(false)}
            >إيقاف مؤقت</button>
            <button
              style={style.secondary}
              onClick={() => {
                setRunning(false);
                setSeconds(minutes * 60);
              }}
            >إعادة ضبط</button>
          </div>
        </section>
      )}

      {page === "الكامبات" && (
        <section style={style.panel}>
          <h2>🏕️ كامباتي</h2>
          <p style={{ color: "#a5a8bd" }}>
            أنشئ كامب وحدد أهدافك وتابع تقدمك.
          </p>

          <input
            style={style.input}
            value={campName}
            onChange={e => setCampName(e.target.value)}
            placeholder="اسم الكامب..."
          />

          <label>مدة الكامب بالأيام</label>
          <input
            style={style.input}
            type="number"
            min="1"
            max="365"
            value={campDays}
            onChange={e => setCampDays(e.target.value)}
          />

          <label>أهداف الكامب، كل هدف في سطر</label>
          <textarea
            style={{ ...style.input, minHeight: 110 }}
            value={campGoals}
            onChange={e => setCampGoals(e.target.value)}
            placeholder={"إنهاء المهام\nمراجعة الدروس\nتحقيق أهدافي"}
          />

          <button style={style.button} onClick={addCamp}>إنشاء الكامب</button>

          {camps.map(camp => {
            const done = camp.goals.filter(g => g.done).length;
            const total = camp.goals.length;
            const progress = total ? Math.round(done / total * 100) : 0;

            return (
              <div key={camp.id} style={{ ...style.panel, marginTop: 20 }}>
                <h2>{camp.name}</h2>
                <p style={{ color: "#a5a8bd" }}>
                  مدة الكامب: {camp.days} يوم
                </p>
                <h3>التقدم: {progress}%</h3>

                <div style={{
                  height: 9,
                  background: "#30344a",
                  borderRadius: 20,
                  overflow: "hidden"
                }}>
                  <div style={{
                    width: progress + "%",
                    height: "100%",
                    background: "#8b70ef"
                  }} />
                </div>

                <h3>أهداف الكامب</h3>

                {camp.goals.map(goal => (
                  <div key={goal.id} style={{ padding: 8 }}>
                    <label>
                      <input
                        type="checkbox"
                        checked={goal.done}
                        onChange={() => toggleGoal(camp.id, goal)}
                        style={{ marginLeft: 10 }}
                      />
                      <span style={{
                        textDecoration: goal.done ? "line-through" : "none"
                      }}>{goal.name}</span>
                    </label>
                  </div>
                ))}

                <input
                  style={style.input}
                  value={goalInputs[camp.id] || ""}
                  onChange={e => setGoalInputs(old => ({
                    ...old,
                    [camp.id]: e.target.value
                  }))}
                  placeholder="أضف هدفًا جديدًا..."
                />

                <button style={style.button} onClick={() => addGoal(camp.id)}>
                  إضافة هدف
                </button>
                <button style={style.secondary} onClick={() => deleteCamp(camp.id)}>
                  حذف الكامب
                </button>
              </div>
            );
          })}

          {camps.length === 0 && (
            <p style={{ color: "#999db2" }}>لم تنشئ أي كامب بعد.</p>
          )}
        </section>
      )}

      {page === "الإحصائيات" && (
        <section style={style.panel}>
          <h2>إحصائياتي 📊</h2>
          <p>إجمالي المهام: {tasks.length}</p>
          <p>المهام المكتملة: {completed}</p>
          <p>
            نسبة الإنجاز: {tasks.length
              ? Math.round(completed / tasks.length * 100)
              : 0}%
          </p>
          <p>XP: {xp}</p>
          <p>عدد الكامبات: {camps.length}</p>
          <p>الأهداف المكتملة: {completedGoals} من {totalGoals}</p>
        </section>
      )}
    </div>
  );
}
