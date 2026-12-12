"use client";

import { useState } from "react";
import { siteConfig } from "@/config/site";
import Tick from "./Tick";

/** A mailto link dressed up as a captcha checkbox. */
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
        <strong>I’m a human</strong>
        <span>or an agent emailing on behalf of one</span>
      </span>
    </a>
  );
}
