```jsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "../../lib/supabase";

export default function Home() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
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

  const loadData = useCallback(async () => {
    if (!user) return;

    setDataLoading(true);

    try {
      const [tasksResult, campsResult, goalsResult] = await Promise.all([
        supabase
          .from("tasks")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: true }),

        supabase
          .from("camps")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),

        supabase
          .from("camp_goals")
          .select("*")
          .eq("user_id", user.id)
      ]);

      if (tasksResult.error) throw tasksResult.error;
      if (campsResult.error) throw campsResult.error;
      if (goalsResult.error) throw goalsResult.error;

      setTasks(
        tasksResult.data.map(t => ({
          id: t.id,
          name: t.title,
          done: t.completed
        }))
      );

      setCamps(
        campsResult.data.map(c => ({
          id: c.id,
          name: c.name,
          days: c.duration,
          createdAt: new Date(c.start_date).getTime(),
          goals: goalsResult.data
            .filter(g => g.camp_id === c.id)
            .map(g => ({
              id: g.id,
              name: g.title,
              done: g.completed
            }))
        }))
      );
    } catch (error) {
      console.error("Load error:", error);
      alert("حدث خطأ أثناء تحميل البيانات: " + error.message);
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadData();
    } else {
      setTasks([]);
      setCamps([]);
    }
  }, [user, loadData]);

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

  async function addTask() {
    if (!task.trim() || !user) return;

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
      alert("تعذر إضافة المهمة: " + error.message);
      return;
    }

    setTasks(prev => [
      ...prev,
      { id: data.id, name: data.title, done: data.completed }
    ]);

    setTask("");
  }

  async function toggleTask(taskId, currentDone) {
    const { error } = await supabase
      .from("tasks")
      .update({ completed: !currentDone })
      .eq("id", taskId)
      .eq("user_id", user.id);

    if (error) {
      alert("تعذر تحديث المهمة: " + error.message);
      return;
    }

    setTasks(prev =>
      prev.map(t =>
        t.id === taskId ? { ...t, done: !currentDone } : t
      )
    );
  }

  async function deleteTask(taskId) {
    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", taskId)
      .eq("user_id", user.id);

    if (error) {
      alert("تعذر حذف المهمة: " + error.message);
      return;
    }

    setTasks(prev => prev.filter(t => t.id !== taskId));
  }

  async function addCamp() {
    if (!campName.trim() || Number(campDays) < 1 || !user) return;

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
      alert("تعذر إنشاء الكامب: " + error.message);
      return;
    }

    const goals = campGoals
      .split("\n")
      .map(g => g.trim())
      .filter(Boolean);

    let savedGoals = [];

    if (goals.length) {
      const { data, error: goalsError } = await supabase
        .from("camp_goals")
        .insert(
          goals.map(g => ({
            user_id: user.id,
            camp_id: camp.id,
            title: g,
            completed: false
         
