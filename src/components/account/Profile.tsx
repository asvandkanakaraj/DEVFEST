"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Btn } from "@/components/ui/Btn";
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
    <Room title="Profile" ask="Your profile starts here">
      {me && s && (
        <Details key={me.mail} s={s} start={me} act="Save changes" onDone={() => setSaved(true)}>
          <Btn tone="line" onClick={async () => {
            await signOut();
            router.push("/");
          }}>Log out</Btn>
          <span role="status">{saved && "Saved."}</span>
        </Details>
      )}
    </Room>
  );
}
