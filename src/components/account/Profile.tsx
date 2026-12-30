"use client";

import { useState } from "react";
import { studentOf } from "@/lib/college";
import { useStore } from "@/lib/store";
import { Details } from "./Details";
import { Room } from "./Room";

export function Profile() {
  const { me } = useStore();
  const [saved, setSaved] = useState(false);
  const s = me && studentOf(me.mail);
  return (
    <Room title="Profile">
      {me && s && (
        <Details key={me.mail} s={s} start={me} act="Save changes" onDone={() => setSaved(true)}>
          <span role="status">{saved && "Saved."}</span>
        </Details>
      )}
    </Room>
  );
}
