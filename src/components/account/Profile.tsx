"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { studentOf } from "@/lib/college";
import { signOut, useStore } from "@/lib/store";
import { Details } from "./Details";
import { Room } from "./Room";

export function Profile() {
  const { me } = useStore();
  const [saved, setSaved] = useState(false);
  const router = useRouter();
  const s = me && studentOf(me.mail);
  return (
    <Room title="Profile" path="/profile" ask="Sign in to see your profile.">
      {me && s && (
        <Details key={me.mail} s={s} start={me} act="Save changes" onDone={() => setSaved(true)}>
          <button type="button" className="quiet" onClick={async () => {
            await signOut();
            router.push("/");
          }}>Log out</button>
          <span role="status">{saved && "Saved."}</span>
        </Details>
      )}
    </Room>
  );
}
