"use client";

import { useState } from "react";
import { siteConfig } from "@/config/site";
import Tick from "./Tick";

/** A mailto link dressed up as the "I'm not a robot" box. */
export default function EmailCheckbox() {
  const [ticked, setTicked] = useState(false);

  return (
    <a
      href={`mailto:${siteConfig.email}?subject=${encodeURIComponent("Hello Jeremy!")}`}
      className="email-box"
      data-ticked={ticked}
      onClick={() => setTicked(true)}
      data-analytics-click="email_click"
      data-analytics-props={JSON.stringify({
        source: "contact",
        intent: "contact_directly",
        destination_type: "mailto",
      })}
    >
      <span className="email-box-square"><Tick /></span>
      <span>
        <strong>I’m not a robot</strong>
        <span>and I’d like to email Jeremy</span>
      </span>
    </a>
  );
}
