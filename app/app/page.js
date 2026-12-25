
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function Home() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("login");
  const [message, setMessage] = useState("");

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [tasks, setTasks] = useState([]);
  const [task, setTask] = useState("");

  const [camps, setCamps] = useState([]);
  const [campName, setCampName] = useState("");
  const [campDays, setCampDays] = useState("7");
  const [campGoals, setCampGoals] = useState("");

  async function loadData(currentUser) {
    const [taskResult, campResult, goalResult] = await Promise.all([
      supabase.from("tasks").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }),
      supabase.from("camps").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }),
      supabase.from("camp_goals").select("*").eq("user_id", currentUser.id)
    ]);

    if (taskResult.error) {
      setMessage("خطأ تحميل المهام: " + taskResult.error.message);
      return;
    }

    if (campResult.error) {
      setMessage("خطأ تحميل الكامبات: " + campResult.error.message);
      return;
    }

    if (goalResult.error) {
      setMessage("خطأ تحميل الأهداف: " + goalResult.error.message);
      return;
    }

    setTasks((taskResult.data || []).map(t => ({
      id: t.id,
      name: t.title,
      done: t.completed
    })));

    setCamps((campResult.data || []).map(c => ({
      id: c.id,
      name: c.name,
      days: c.duration,
      startDate: c.start_date,
      goals: (goalResult.data || [])
        .filter(g => g.camp_id === c.id)
        .map(g => ({
          id: g.id,
          name: g.title,
          done: g.completed
        }))
    })));
  }

  useEffect(() => {
    let active = true;

    async function start() {
      const { data, error } = await supabase.auth.getSession();

      if (!active) return;

      if (error) {
        setMessage(error.message);
      } else if (data.session?.user) {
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
        }
      }
    );

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleAuth(e) {
    e.preventDefault();
    setMessage("");
    setBusy(true);

    try {
      if (mode === "signup") {
        if (!fullName.trim() || !username.trim()) {
          setMessage("اكتب اسمك واسم المستخدم");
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
          setMessage("تعذر إنشاء الحساب: " + error.message);
        } else if (!data.session) {
          setMessage("تم إنشاء الحساب. افتح بريدك الإلكتروني واضغط رابط التأكيد ثم سجل الدخول.");
          setMode("login");
        } else {
          setMessage("تم إنشاء الحساب بنجاح");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) {
          setMessage("تعذر تسجيل الدخول: " + error.message);
        } else {
          setMessage("تم تسجيل الدخول");
        }
      }
    } catch (err) {
      setMessage("حدث خطأ: " + err.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut();

    if (error) setMessage(error.message);
    else setMessage("تم تسجيل الخروج");
  }

  async function addTask() {
    if (!task.trim()) {
      setMessage("اكتب اسم المهمة أولًا");
      return;
    }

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
      setMessage("خطأ إضافة المهمة: " + error.message);
      return;
    }

    setTasks(old => [
      { id: data.id, name: data.title, done: data.completed },
      ...old
    ]);

    setTask("");
    setMessage("تمت إضافة المهمة");
  }

  async function toggleTask(item) {
    const { error } = await supabase
      .from("tasks")
      .update({ completed: !item.done })
      .eq("id", item.id)
      .eq("user_id", user.id);

    if (error) {
      setMessage("خطأ تحديث المهمة: " + error.message);
      return;
    }

    setTasks(old => old.map(t =>
      t.id === item.id ? { ...t, done: !t.done } : t
    ));
  }

  async function deleteTask(id) {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setMessage("خطأ حذف المهمة: " + error.message);
      return;
    }

    setTasks(old => old.filter(t => t.id !== id));
  }

  async function addCamp() {
    if (!campName.trim()) {
      setMessage("اكتب اسم الكامب أولًا");
      return;
    }

    if (!Number.isInteger(Number(campDays)) || Number(campDays) < 1) {
      setMessage("اكتب مدة كامب صحيحة");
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
      setMessage("خطأ إنشاء الكامب: " + error.message);
      return;
    }

    const goalNames = campGoals
      .split("\n")
      .map(value => value.trim())
      .filter(Boolean);

    let savedGoals = [];

    if (goalNames.length > 0) {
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
        setMessage("الكامب اتحفظ لكن الأهداف لم تحفظ: " + goalError.message);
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

    if (goalNames.length === 0 || savedGoals.length > 0) {
      setMessage("تم إنشاء الكامب بنجاح");
    }
  }

  async function toggleGoal(campId, goal) {
    const { error } = await supabase
      .from("camp_goals")
      .update({ completed: !goal.done })
      .eq("id", goal.id)
      .eq("user_id", user.id);

    if (error) {
      setMessage("خطأ تحديث الهدف: " + error.message);
      return;
    }

    setCamps(old => old.map(c =>
      c.id === campId
        ? {
            ...c,
            goals: c.goals.map(g =>
              g.id === goal.id ? { ...g, done: !g.done } : g
            )
          }
        : c
    ));
  }

  async function deleteCamp(id) {
    const { error: goalsError } = await supabase
      .from("camp_goals")
      .delete()
      .eq("camp_id", id)
      .eq("user_id", user.id);

    if (goalsError) {
      setMessage("تعذر حذف أهداف الكامب: " + goalsError.message);
      return;
    }

    const { error } = await supabase
      .from("camps")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      setMessage("خطأ حذف الكامب: " + error.message);
      return;
    }

    setCamps(old => old.filter(c => c.id !== id));
    setMessage("تم حذف الكامب");
  }

  const inputStyle = {
    width: "100%",
    padding: "13px",
    marginTop: "8px",
    marginBottom: "12px",
    borderRadius: "10px",
    border: "1px solid #343b4c",
    background: "#171c28",
    color: "white",
    fontSize: "15px",
    boxSizing: "border-box"
  };

  const buttonStyle = {
    padding: "12px 18px",
    border: "none",
    borderRadius: "10px",
    background: "#8b5cf6",
    color: "white",
    cursor: "pointer",
    fontWeight: "bold"
  };

  const cardStyle = {
    background: "#171c28",
    border: "1px solid #293142",
    borderRadius: "14px",
    padding: "18px",
    marginTop: "15px"
  };

  if (loading) {
    return <main style={{ background: "#0d111b", color: "white", minHeight: "100vh", padding: 30 }}>جاري تحميل +A...</main>;
  }

  return (
    <main dir="rtl" style={{
      minHeight: "100vh",
      background: "#0d111b",
      color: "#f4f5f7",
      padding: "25px 16px",
      fontFamily: "Arial, sans-serif"
    }}>
      <div style={{ maxWidth: "850px", margin: "auto" }}>
        <header style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 25
        }}>
          <div>
            <h1 style={{ color: "#a78bfa", margin: 0, fontSize: 34 }}>+A</h1>
            <p style={{ color: "#9ca3af", margin: "5px 0" }}>Your Goals. Your Camp.</p>
          </div>
          {user && <button style={buttonStyle} onClick={logout}>تسجيل الخروج</button>}
        </header>

        {message && (
          <div style={{
            ...cardStyle,
            color: "#c4b5fd",
            marginBottom: 18
          }}>
            {message}
          </div>
        )}

        {!user ? (
          <section style={{ ...cardStyle, maxWidth: 450, margin: "35px auto" }}>
            <h2>{mode === "login" ? "تسجيل الدخول" : "إنشاء حساب جديد"}</h2>

            <form onSubmit={handleAuth}>
              {mode === "signup" && (
                <>
                  <label>الاسم الكامل</label>
                  <input style={inputStyle} value={fullName} onChange={e => setFullName(e.target.value)} placeholder="اكتب اسمك" />

                  <label>اسم المستخدم</label>
                  <input style={inputStyle} value={username} onChange={e => setUsername(e.target.value)} placeholder="Username" />
                </>
              )}

              <label>البريد الإلكتروني</label>
              <input style={inputStyle} type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" />

              <label>كلمة المرور</label>
              <input style={inputStyle} type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور" />

              <button disabled={busy} style={{ ...buttonStyle, width: "100%", opacity: busy ? 0.6 : 1 }}>
                {busy ? "جاري التنفيذ..." : mode === "login" ? "دخول" : "إنشاء الحساب"}
              </button>
            </form>

            <button
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setMessage("");
              }}
              style={{
                background: "transparent",
                border: "none",
                color: "#c4b5fd",
                cursor: "pointer",
                marginTop: 18,
                width: "100%"
              }}
            >
              {mode === "login" ? "ليس لديك حساب؟ أنشئ حسابًا" : "لديك حساب؟ سجل الدخول"}
            </button>
          </section>
        ) : (
          <>
            <section style={cardStyle}>
              <h2>أهلًا بيك في +A 👋</h2>
              <p style={{ color: "#9ca3af" }}>{user.user_metadata?.full_name || user.email}</p>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <div style={{ ...cardStyle, flex: 1, minWidth: 120, margin: 0 }}>
                  <h3>{tasks.length}</h3>
                  <p style={{ color: "#9ca3af" }}>كل المهام</p>
                </div>
                <div style={{ ...cardStyle, flex: 1, minWidth: 120, margin: 0 }}>
                  <h3>{tasks.filter(t => t.done).length}</h3>
                  <p style={{ color: "#9ca3af" }}>مهام مكتملة</p>
                </div>
                <div style={{ ...cardStyle, flex: 1, minWidth: 120, margin: 0 }}>
                  <h3>{camps.length}</h3>
                  <p style={{ color: "#9ca3af" }}>الكامبات</p>
                </div>
              </div>
            </section>

            <section style={cardStyle}>
              <h2>المهام</h2>
              <form onSubmit={e => { e.preventDefault(); addTask(); }}>
                <input style={inputStyle} value={task} onChange={e => setTask(e.target.value)} placeholder="اكتب مهمة جديدة..." />
                <button style={buttonStyle}>إضافة مهمة</button>
              </form>

              {tasks.length === 0 && <p style={{ color: "#9ca3af" }}>لسه مفيش مهام. أضف أول مهمة!</p>}

              {tasks.map(item => (
                <div key={item.id} style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  borderBottom: "1px solid #293142",
                  padding: "13px 0"
                }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
                    <input type="checkbox" checked={item.done} onChange={() => toggleTask(item)} />
                    <span style={{ textDecoration: item.done ? "line-through" : "none", color: item.done ? "#777" : "white" }}>
                      {item.name}
                    </span>
                  </label>
                  <button onClick={() => deleteTask(item.id)} style={{ ...buttonStyle, background: "#7f2938" }}>حذف</button>
                </div>
              ))}
            </section>

            <section style={cardStyle}>
              <h2>إنشاء كامب جديد</h2>
              <label>اسم الكامب</label>
              <input style={inputStyle} value={campName} onChange={e => setCampName(e.target.value)} placeholder="مثال: كامب الإنجاز" />

              <label>مدة الكامب بالأيام</label>
              <input style={inputStyle} type="number" min="1" value={campDays} onChange={e => setCampDays(e.target.value)} />

              <label>أهداف الكامب (كل هدف في سطر)</label>
              <textarea style={{ ...inputStyle, minHeight: 100, resize: "vertical" }} value={campGoals} onChange={e => setCampGoals(e.target.value)} placeholder={"إنهاء الوحدة الأولى\nمراجعة الدروس"} />

              <button style={buttonStyle} onClick={addCamp}>إنشاء الكامب</button>
            </section>

            <section style={cardStyle}>
              <h2>كامباتي</h2>
              {camps.length === 0 && <p style={{ color: "#9ca3af" }}>لم تنشئ أي كامب حتى الآن.</p>}

              {camps.map(camp => (
                <div key={camp.id} style={{ ...cardStyle, marginTop: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                    <div>
                      <h3 style={{ margin: "0 0 8px" }}>{camp.name}</h3>
                      <p style={{ color: "#9ca3af", margin: 0 }}>المدة: {camp.days} يوم</p>
                    </div>
                    <button style={{ ...buttonStyle, background: "#7f2938", alignSelf: "start" }} onClick={() => deleteCamp(camp.id)}>حذف الكامب</button>
                  </div>

                  <h4>الأهداف</h4>
                  {camp.goals.length === 0 && <p style={{ color: "#9ca3af" }}>لا توجد أهداف لهذا الكامب.</p>}

                  {camp.goals.map(goal => (
                    <label key={goal.id} style={{ display: "flex", gap: 10, padding: "8px 0" }}>
                      <input type="checkbox" checked={goal.done} onChange={() => toggleGoal(camp.id, goal)} />
                      <span style={{ textDecoration: goal.done ? "line-through" : "none", color: goal.done ? "#777" : "white" }}>
                        {goal.name}
                      </span>
                    </label>
                  ))}
                </div>
              ))}
            </section>
          </>
        )}

        <footer style={{ textAlign: "center", color: "#687386", padding: 25 }}>
          +A — Your Goals. Your Camp.
        </footer>
      </div>
    </main>
  );
}
