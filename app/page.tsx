"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type NoteStyle = "yellow" | "blue" | "pink" | "white";

type Note = {
  id: number;
  name: string;
  message: string;
  style: NoteStyle;
  created_at: string;
  wall_date: string;
};

const MAX_MESSAGE_LENGTH = 100;

const noteStyleClasses: Record<NoteStyle, string> = {
  yellow: "border-yellow-300 bg-yellow-200",
  blue: "border-blue-300 bg-blue-200",
  pink: "border-pink-300 bg-pink-200",
  white: "border-gray-200 bg-white",
};

const styleOptions: {
  id: NoteStyle;
  name: string;
  previewClass: string;
}[] = [
  {
    id: "yellow",
    name: "经典黄色",
    previewClass: "bg-yellow-200",
  },
  {
    id: "blue",
    name: "清新蓝色",
    previewClass: "bg-blue-200",
  },
  {
    id: "pink",
    name: "浪漫粉色",
    previewClass: "bg-pink-200",
  },
  {
    id: "white",
    name: "极简白色",
    previewClass: "border border-gray-200 bg-white",
  },
];

function getWallDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function parseWallDate(wallDate: string) {
  const [year, month, day] = wallDate
    .split("-")
    .map(Number);

  return new Date(year, month - 1, day);
}

function formatWallDate(wallDate: string) {
  if (!wallDate) {
    return "";
  }

  return parseWallDate(wallDate).toLocaleDateString(
    "zh-CN",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  );
}

function formatTime(createdAt: string) {
  return new Date(createdAt).toLocaleTimeString(
    "zh-CN",
    {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    },
  );
}

export default function Home() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  const [selectedStyle, setSelectedStyle] =
    useState<NoteStyle>("yellow");

  const [notes, setNotes] = useState<Note[]>([]);

  const [todayDate, setTodayDate] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [errorMessage, setErrorMessage] =
    useState("");

  useEffect(() => {
    const currentDate = getWallDate(new Date());

    setTodayDate(currentDate);
    setSelectedDate(currentDate);
  }, []);

  useEffect(() => {
    if (!selectedDate) {
      return;
    }

    let cancelled = false;

    async function loadNotes() {
      setLoading(true);
      setNotes([]);
      setErrorMessage("");

      const { data, error } = await supabase
        .from("notes")
        .select(
          "id, name, message, style, created_at, wall_date",
        )
        .eq("wall_date", selectedDate)
        .order("created_at", {
          ascending: false,
        });

      if (cancelled) {
        return;
      }

      if (error) {
        console.error(error);

        setErrorMessage(
          "读取便签失败，请稍后重试。",
        );

        setLoading(false);
        return;
      }

      setNotes((data ?? []) as Note[]);
      setLoading(false);
    }

    void loadNotes();

    return () => {
      cancelled = true;
    };
  }, [selectedDate]);

  const isToday =
    selectedDate !== "" &&
    selectedDate === todayDate;

  const canSubmit =
    isToday &&
    name.trim().length > 0 &&
    message.trim().length > 0 &&
    message.length <= MAX_MESSAGE_LENGTH &&
    !submitting;

  function changeDate(numberOfDays: number) {
    if (!selectedDate) {
      return;
    }

    const date = parseWallDate(selectedDate);

    date.setDate(date.getDate() + numberOfDays);

    const nextDate = getWallDate(date);

    // 不允许进入未来日期
    if (todayDate && nextDate > todayDate) {
      return;
    }

    setSelectedDate(nextDate);
  }

  async function addNote() {
    if (!isToday) {
      alert("历史便签墙只能查看，不能发布留言！");
      return;
    }

    if (!name.trim()) {
      alert("请输入你的名字！");
      return;
    }

    if (!message.trim()) {
      alert("请输入留言内容！");
      return;
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      alert(
        `留言不能超过 ${MAX_MESSAGE_LENGTH} 个字符！`,
      );
      return;
    }

    setSubmitting(true);
    setErrorMessage("");

    const { data, error } = await supabase
      .from("notes")
      .insert({
        name: name.trim(),
        message: message.trim(),
        style: selectedStyle,
        wall_date: todayDate,
      })
      .select(
        "id, name, message, style, created_at, wall_date",
      )
      .single();

    if (error) {
      console.error(error);

      setErrorMessage(
        "发布失败，请检查数据库连接和权限。",
      );

      setSubmitting(false);
      return;
    }

    setNotes((currentNotes) => [
      data as Note,
      ...currentNotes,
    ]);

    setName("");
    setMessage("");
    setSelectedStyle("yellow");
    setSubmitting(false);
  }

  return (
    <main className="min-h-screen bg-yellow-50 px-5 py-10">
      <div className="mx-auto max-w-4xl">
        <header className="text-center">
          <h1 className="text-4xl font-bold tracking-tight">
            Sticky Wall
          </h1>

          <p className="mt-4 text-gray-600">
            每天一面墙
          </p>
        </header>

        <nav
          className="
            mt-8 flex items-center justify-between
            rounded-2xl bg-white p-4 shadow-sm
          "
          aria-label="便签墙日期导航"
        >
          <button
            type="button"
            onClick={() => changeDate(-1)}
            disabled={!selectedDate}
            className="
              rounded-lg px-4 py-2 font-medium
              hover:bg-gray-100
              disabled:cursor-not-allowed
              disabled:text-gray-300
            "
          >
            ← 前一天
          </button>

          <div className="text-center">
            <p className="font-semibold">
              {selectedDate
                ? formatWallDate(selectedDate)
                : "正在读取日期……"}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              {isToday ? "今天" : "历史便签墙"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => changeDate(1)}
            disabled={
              !selectedDate ||
              selectedDate >= todayDate
            }
            className="
              rounded-lg px-4 py-2 font-medium
              hover:bg-gray-100
              disabled:cursor-not-allowed
              disabled:text-gray-300
            "
          >
            后一天 →
          </button>
        </nav>

        {!isToday && todayDate && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setSelectedDate(todayDate)}
              className="
                rounded-full border border-gray-300
                bg-white px-5 py-2 text-sm
                hover:bg-gray-100
              "
            >
              回到今天
            </button>
          </div>
        )}

        <section className="mt-10">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-semibold">
              {isToday
                ? "今天的公共留言墙"
                : `${formatWallDate(
                    selectedDate,
                  )}的留言墙`}
            </h2>

            <p className="shrink-0 text-sm text-gray-500">
              {notes.length} 张便签
            </p>
          </div>

          {errorMessage && (
            <p
              className="
                mt-5 rounded-lg bg-red-100
                p-4 text-red-700
              "
            >
              {errorMessage}
            </p>
          )}

          {loading ? (
            <p className="mt-8 text-center text-gray-500">
              正在读取便签……
            </p>
          ) : notes.length === 0 ? (
            <div
              className="
                mt-5 rounded-xl border
                border-dashed border-gray-300
                bg-white/60 p-10 text-center
              "
            >
              <p className="text-gray-600">
                {isToday
                  ? "今天还没有便签。"
                  : "这一天没有留下便签。"}
              </p>

              {isToday && (
                <p className="mt-2 text-sm text-gray-500">
                  来写下今天的第一句话吧！
                </p>
              )}
            </div>
          ) : (
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              {notes.map((note) => (
                <article
                  key={note.id}
                  className={`
                    min-h-44 rounded-xl border
                    p-5 shadow-sm
                    ${
                      noteStyleClasses[note.style] ??
                      noteStyleClasses.yellow
                    }
                  `}
                >
                  <p className="font-bold">
                    {note.name}
                  </p>

                  <p
                    className="
                      mt-3 whitespace-pre-wrap
                      break-words leading-7
                    "
                  >
                    {note.message}
                  </p>

                  <p className="mt-5 text-sm text-gray-600">
                    {formatTime(note.created_at)}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        {isToday ? (
          <section
            className="
              mt-10 rounded-2xl
              bg-white p-6 shadow
            "
          >
            <h2 className="text-xl font-semibold">
              写下一张便签
            </h2>

            <label
              htmlFor="name"
              className="mt-5 block text-sm font-medium"
            >
              你的名字
            </label>

            <input
              id="name"
              type="text"
              maxLength={20}
              className="
                mt-2 w-full rounded-lg
                border border-gray-300 p-3
                outline-none focus:border-black
              "
              placeholder="请输入名字"
              value={name}
              onChange={(event) =>
                setName(event.target.value)
              }
            />

            <label
              htmlFor="message"
              className="mt-5 block text-sm font-medium"
            >
              留言内容
            </label>

            <textarea
              id="message"
              maxLength={MAX_MESSAGE_LENGTH}
              className="
                mt-2 min-h-32 w-full resize-none
                rounded-lg border border-gray-300
                p-3 outline-none focus:border-black
              "
              placeholder="写下你今天想说的话……"
              value={message}
              onChange={(event) =>
                setMessage(event.target.value)
              }
            />

            <div className="mt-1 flex justify-end">
              <p
                className={`text-sm ${
                  message.length ===
                  MAX_MESSAGE_LENGTH
                    ? "font-semibold text-red-600"
                    : "text-gray-500"
                }`}
              >
                {message.length} /{" "}
                {MAX_MESSAGE_LENGTH}
              </p>
            </div>

            <fieldset className="mt-5">
              <legend className="text-sm font-medium">
                选择便签样式
              </legend>

              <div
                className="
                  mt-3 grid grid-cols-2
                  gap-3 sm:grid-cols-4
                "
              >
                {styleOptions.map((option) => {
                  const isSelected =
                    selectedStyle === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() =>
                        setSelectedStyle(option.id)
                      }
                      className={`
                        rounded-xl border-2
                        p-3 text-left transition
                        ${
                          isSelected
                            ? "border-black ring-2 ring-black/10"
                            : "border-transparent hover:border-gray-300"
                        }
                      `}
                    >
                      <span
                        className={`
                          block h-14 rounded-lg
                          ${option.previewClass}
                        `}
                      />

                      <span
                        className="
                          mt-2 block text-center text-sm
                        "
                      >
                        {option.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <button
              type="button"
              onClick={addNote}
              disabled={!canSubmit}
              className="
                mt-6 w-full rounded-lg
                bg-black py-3 font-medium
                text-white transition
                hover:bg-gray-800
                disabled:cursor-not-allowed
                disabled:bg-gray-300
              "
            >
              {submitting
                ? "正在发布……"
                : "发布便签"}
            </button>
          </section>
        ) : (
          <section
            className="
              mt-10 rounded-2xl border
              border-dashed border-gray-300
              bg-white/60 p-8 text-center
            "
          >
            <p className="font-medium">
              这是历史便签墙
            </p>

            <p className="mt-2 text-sm text-gray-500">
              历史墙只能查看，不能继续发布便签。
            </p>

            <button
              type="button"
              onClick={() => setSelectedDate(todayDate)}
              className="
                mt-5 rounded-lg bg-black
                px-6 py-3 text-white
                hover:bg-gray-800
              "
            >
              回到今天写便签
            </button>
          </section>
        )}
      </div>
    </main>
  );
}