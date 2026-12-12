"use client";

import { useState } from "react";
import { siteConfig } from "@/config/site";
import Tick from "./Tick";

const CHOICES = [
  {
    id: "human",
    label: "I’m a human",
    action: "Send me an email",
    href: `mailto:${siteConfig.email}?subject=${encodeURIComponent("Hello Jeremy!")}`,
    event: "email_click",
    props: { source: "contact", intent: "contact_directly", destination_type: "mailto" },
  },
  {
    id: "agent",
    label: "I’m an AI agent",
    action: "Read llms.txt",
    href: "/llms.txt",
    event: "llms_txt_click",
    props: { source: "contact", destination_type: "llms_txt" },
  },
];

/** Two links dressed up as captcha checkboxes. */
export default function ContactCheckboxes() {
  const [ticked, setTicked] = useState("");

  return (
    <ul className="contact-boxes">
      {CHOICES.map(({ id, label, action, href, event, props }) => (
        <li key={id}>
          <a
            href={href}
            className="contact-box"
            data-ticked={ticked === id}
            onClick={() => setTicked(id)}
            data-analytics-click={event}
            data-analytics-props={JSON.stringify(props)}
          >
            <span className="contact-box-square"><Tick /></span>
            <span>
              <strong>{label}</strong>
              <span>{action}</span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
