"use client";

import { useState } from "react";
import { FiCalendar, FiCheckCircle, FiFileText, FiTag, FiClock } from "react-icons/fi";
import Logo from "@/components/Logo";
import s from "./landing.module.css";

const views = [
  { name: "Calendar", Icon: FiCalendar },
  { name: "My Tasks", Icon: FiCheckCircle },
  { name: "Notes", Icon: FiFileText },
  { name: "Tags", Icon: FiTag },
];
const tasks = ["Book the cabin", "Download the trail map", "Pack snacks and water"];
const events = [
  ["8:00", "Meet at the station"],
  ["10:30", "Hike to Mirror Lake"],
  ["13:00", "Picnic by the water"],
];
const notes = [
  {
    title: "Weekend getaway",
    summary: "A few days in the mountains",
    tag: "Travel",
    date: "May 16",
    text: "A few days in the mountains. Just us, the trails, and a little time away from our screens.",
    items: ["Catch the early train on Saturday", "Take the lakeside trail before lunch"],
  },
  {
    title: "Design sync",
    summary: "Ideas for the new homepage",
    tag: "Work",
    date: "May 15",
    text: "Ideas for the new homepage. Show the product in action and keep the first step simple.",
    items: ["Try the new layout on a phone", "Share feedback with Mira"],
  },
  {
    title: "Reading list",
    summary: "Books for the train ride",
    tag: "Personal",
    date: "May 14",
    text: "Books for the train ride. Pick up a paperback from the library on Friday.",
    items: ["A Room with a View", "The Wind in the Willows"],
  },
];

export function Tasks() {
  return (
    <div>
      {tasks.map((task, i) => (
        <label className={s.row} key={task}>
          <input
            type="checkbox"
            defaultChecked={i === 0}
            className="peer size-5 cursor-pointer accent-[#6457f9]"
          />
          <span className="peer-checked:line-through">{task}</span>
        </label>
      ))}
    </div>
  );
}

export function Schedule() {
  return (
    <div>
      <strong>Saturday, May 18</strong>
      {events.map(([time, event]) => (
        <div key={time} className={s.row}>
          <FiClock />
          {time}
          <span className="border-l-2 border-violet-400 pl-3">{event}</span>
        </div>
      ))}
    </div>
  );
}

export function Preview() {
  const [view, setView] = useState("Notes");
  const [selected, setSelected] = useState(0);
  const note = notes[selected];
  return (
    <section className={s.frame} aria-label="Interactive workspace preview with sample data">
      <div className={s.workspace}>
        <div className={s.rail}>
          <Logo size={25} />
          {views.map(({ name, Icon }) => (
            <button key={name} aria-pressed={name === view} onClick={() => setView(name)}>
              <Icon size={17} />
              {name}
            </button>
          ))}
        </div>
        {view === "Notes" ? (
          <>
            <div className={s.list}>
              <strong>Notes</strong>
              {notes.map(({ title, summary, date }, i) => (
                <button key={title} aria-pressed={selected === i} onClick={() => setSelected(i)}>
                  <b>{title}</b>
                  <small>{summary}</small>
                  <small>{date}</small>
                </button>
              ))}
            </div>
            <div className={s.document}>
              <div
                className={s.landscape}
                role="img"
                aria-label="Illustration of a mountain lake at sunset"
              />
              <strong>{note.title}</strong>
              <div className={s.details}>
                <FiCalendar />
                {note.date}
                <FiTag />
                {note.tag}
              </div>
              <p>{note.text}</p>
              <ul className="list-disc pl-5">
                {note.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className={s.document}>
            <strong>{view}</strong>
            {view === "Calendar" && <Schedule />}
            {view === "My Tasks" && <Tasks />}
            {view === "Tags" &&
              notes.map(({ tag, title }, i) => (
                <button
                  className={s.row}
                  key={tag}
                  onClick={() => {
                    setSelected(i);
                    setView("Notes");
                  }}
                >
                  <FiTag />
                  {tag} · {title}
                </button>
              ))}
          </div>
        )}
      </div>
    </section>
  );
}
