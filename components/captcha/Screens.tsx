import { createContext, useContext, type ReactNode } from "react";
import type { ScreenId } from "@/lib/captcha";
import Tick from "../Tick";
import "./screens.css";

interface Screen {
  /** Parts that count as finding the bug. */
  bug: string[];
  /** What is wrong, said once it is found. */
  why: string;
  view: ReactNode;
}

interface PartState {
  bug: string[];
  picked: string[];
  settled: boolean;
  onPick: (id: string, at: number) => void;
}

const PartContext = createContext<PartState | null>(null);

/** Something on the screen that can be clicked. */
function Part({ id, className = "", children }: { id: string; className?: string; children: ReactNode }) {
  const state = useContext(PartContext);
  if (!state) return null;
  const isBug = state.settled && state.bug.includes(id);

  return (
    <button
      type="button"
      className={`part ${className}`}
      data-state={isBug ? "bug" : state.picked.includes(id) ? "fine" : undefined}
      disabled={state.settled}
      onClick={(event) => state.onPick(id, event.timeStamp)}
    >
      {children}
      {isBug && <Tick />}
    </button>
  );
}

const weeks = [[1, 2, 3, 4, 5, 6, 7], [8, 9, 10, 11, 12, 13, 14], [15, 16, 17, 18, 19, 20, 21], [22, 23, 24, 25, 26, 27, 28], [29, 30]];

/** Small made-up apps, each with one thing wrong. */
export const screens: Record<ScreenId, Screen> = {
  till: {
    bug: ["total"],
    why: "That adds up to $15.50.",
    view: (
      <>
        <Part id="title" className="app-title">Corner Café</Part>
        <Part id="coffee" className="row"><span>Flat white</span><span>$4.50</span></Part>
        <Part id="cake" className="row"><span>Banana bread</span><span>$6.50</span></Part>
        <Part id="refill" className="row"><span>Second flat white</span><span>$4.50</span></Part>
        <Part id="total" className="row row-total"><span>Total</span><span>$51.50</span></Part>
        <Part id="pay" className="app-button">Pay now</Part>
      </>
    ),
  },
  boarding: {
    bug: ["boards", "departs"],
    why: "It boards half an hour after it leaves.",
    view: (
      <>
        <Part id="airline" className="app-small">Boarding pass</Part>
        <Part id="route" className="app-huge">SYD → MEL</Part>
        <span className="pairs">
          <Part id="departs"><small>Departs</small>10:15</Part>
          <Part id="boards"><small>Boards</small>10:45</Part>
          <Part id="gate"><small>Gate</small>12</Part>
          <Part id="seat"><small>Seat</small>17A</Part>
        </span>
        <Part id="barcode" className="barcode"><span className="visually-hidden">Barcode</span></Part>
      </>
    ),
  },
  cancel: {
    bug: ["left", "right"],
    why: "Both buttons say Cancel.",
    view: (
      <span className="dialog">
        <Part id="title" className="app-title">Cancel your subscription?</Part>
        <Part id="body">You’ll lose access to all 3 episodes you were going to watch.</Part>
        <span className="buttons">
          <Part id="left" className="app-button app-button-quiet">Cancel</Part>
          <Part id="right" className="app-button">Cancel</Part>
        </span>
      </span>
    ),
  },
  calendar: {
    bug: ["last"],
    why: "February has never had a 30th.",
    view: (
      <>
        <Part id="month" className="app-title">February</Part>
        <Part id="days" className="week app-small">{["M", "T", "W", "T", "F", "S", "S"].map((day, i) => <span key={i}>{day}</span>)}</Part>
        {weeks.map((week, i) => (
          <Part key={i} id={["one", "two", "three", "four", "last"][i]} className="week">
            {week.map((day) => <span key={day} data-today={day === 11}>{day}</span>)}
          </Part>
        ))}
      </>
    ),
  },
  forecast: {
    bug: ["wed", "thu"],
    why: "Thursday comes before Wednesday.",
    view: (
      <>
        <Part id="city" className="app-title">Sydney</Part>
        <Part id="now" className="app-huge">24°</Part>
        <Part id="mon" className="row"><span>Monday</span><span>Sunny</span><span>26°</span></Part>
        <Part id="tue" className="row"><span>Tuesday</span><span>Sunny</span><span>27°</span></Part>
        <Part id="thu" className="row"><span>Thursday</span><span>Cloudy</span><span>23°</span></Part>
        <Part id="wed" className="row"><span>Wednesday</span><span>Rain</span><span>19°</span></Part>
        <Part id="fri" className="row"><span>Friday</span><span>Rain</span><span>18°</span></Part>
      </>
    ),
  },
  player: {
    bug: ["elapsed", "length"],
    why: "It’s 4:12 into a 3:05 song.",
    view: (
      <>
        <Part id="cover" className="cover"><span className="visually-hidden">Album cover</span></Part>
        <Part id="song" className="app-title">Regression to the Mean</Part>
        <Part id="band" className="app-small">The Standard Deviations</Part>
        <span className="buttons times">
          <Part id="elapsed">4:12</Part>
          <span className="bar"><span style={{ width: "62%" }} /></span>
          <Part id="length">3:05</Part>
        </span>
        <span className="buttons controls">
          <Part id="back"><span aria-hidden="true">◀◀</span><span className="visually-hidden">Back</span></Part>
          <Part id="play"><span aria-hidden="true">▶</span><span className="visually-hidden">Play</span></Part>
          <Part id="next"><span aria-hidden="true">▶▶</span><span className="visually-hidden">Next</span></Part>
        </span>
      </>
    ),
  },
  signup: {
    bug: ["error"],
    why: "It just gave away Dave’s password.",
    view: (
      <>
        <Part id="title" className="app-title">Create your account</Part>
        <Part id="email" className="field"><small>Email</small>sam@example.com</Part>
        <Part id="password" className="field field-error"><small>Password</small>••••••••</Part>
        <Part id="error" className="error">That password is already taken by dave_92</Part>
        <Part id="submit" className="app-button">Sign up</Part>
      </>
    ),
  },
  push: {
    bug: ["greeting"],
    why: "That was meant to be a name.",
    view: (
      <>
        <Part id="clock" className="app-huge">9:41</Part>
        <Part id="date">Saturday 12 December</Part>
        <Part id="greeting" className="notice"><strong>Parcel Post</strong>Hi {"{first_name}"}, your order is on its way!</Part>
        <Part id="reminder" className="notice"><strong>Reminders</strong>Call the dentist back</Part>
        <Part id="steps" className="notice"><strong>Steps</strong>You’re 400 steps from your goal</Part>
      </>
    ),
  },
  poll: {
    bug: ["both", "dogs"],
    why: "10% has a longer bar than 55%.",
    view: (
      <>
        <Part id="question" className="app-title">Best pet?</Part>
        <Part id="dogs" className="vote"><span>Dogs</span><span>55%</span><i style={{ width: "38%" }} /></Part>
        <Part id="cats" className="vote"><span>Cats</span><span>35%</span><i style={{ width: "24%" }} /></Part>
        <Part id="both" className="vote"><span>Both, at once</span><span>10%</span><i style={{ width: "84%" }} /></Part>
        <Part id="votes" className="app-small">1,204 votes</Part>
      </>
    ),
  },
  storage: {
    bug: ["storage"],
    why: "64 GB doesn’t fit in 32 GB.",
    view: (
      <>
        <Part id="title" className="app-title">Settings</Part>
        <Part id="wifi" className="row"><span>Wi-Fi</span><span>Home</span></Part>
        <Part id="battery" className="row"><span>Battery</span><span>81%</span></Part>
        <Part id="storage" className="row"><span>Storage</span><span>64 of 32 GB used</span></Part>
        <Part id="volume" className="row"><span>Volume</span><span>Medium</span></Part>
        <Part id="update" className="row"><span>Software</span><span>Up to date</span></Part>
      </>
    ),
  },
  cookies: {
    bug: ["all", "everything"],
    why: "There’s no way to say no.",
    view: (
      <>
        <Part id="headline" className="app-title">Local man finishes jigsaw</Part>
        <Part id="story">“There was one piece left over,” he told reporters.</Part>
        <span className="dialog">
          <Part id="notice">We value your privacy.</Part>
          <span className="buttons">
            <Part id="all" className="app-button">Accept all</Part>
            <Part id="everything" className="app-button app-button-quiet">Accept lots</Part>
          </span>
        </span>
      </>
    ),
  },
  parcel: {
    bug: ["shipped", "delivered"],
    why: "It was delivered the day before it shipped.",
    view: (
      <>
        <Part id="title" className="app-title">Track your parcel</Part>
        <Part id="ordered" className="stage"><span>Ordered</span><span>Mon 2 March</span></Part>
        <Part id="packed" className="stage"><span>Packed</span><span>Tue 3 March</span></Part>
        <Part id="shipped" className="stage"><span>Shipped</span><span>Fri 6 March</span></Part>
        <Part id="delivered" className="stage"><span>Delivered</span><span>Thu 5 March</span></Part>
        <Part id="help" className="app-button app-button-quiet">Get help</Part>
      </>
    ),
  },
};

export default function ScreenView({ id, picked, settled, onPick }: { id: ScreenId } & Omit<PartState, "bug">) {
  const { bug, view } = screens[id];
  return (
    <div className="captcha-stage screen" data-screen={id}>
      <PartContext value={{ bug, picked, settled, onPick }}>
        <div className="app">{view}</div>
      </PartContext>
    </div>
  );
}
