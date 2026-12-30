import type { FestEvent } from "@/content/events";

const List = ({ title, items }: { title: string; items: string[] }) => (
  <div>
    <h3 className="heading">{title}</h3>
    <ul className="ev__list">{items.map((r) => <li key={r}>{r}</li>)}</ul>
  </div>
);

/** Everything there is to know, as plain text: nothing here waits for an animation or a click. */
export function EventDetails({ e }: { e: FestEvent }) {
  const [lead, ...more] = e.about, workshop = e.kind === "Workshop";
  return (
    <>
      <section className="ev__sec ink" aria-labelledby="about">
        <div className="grid12">
          <h2 id="about" className="display">The brief</h2>
          <div className="ev__about">
            <p className="ev__lead">{lead}</p>
            {more.map((p) => <p key={p} className="copy">{p}</p>)}
          </div>
        </div>
      </section>
      <section className="ev__sec ink" aria-labelledby="rounds">
        <div className="grid12">
          <h2 id="rounds" className="display">{workshop ? "The session" : "The rounds"}</h2>
          <ol className="ev__rounds">
            {e.rounds.map((r, i) => (
              <li key={r.title}>
                <span className="ev__n" aria-hidden>{i + 1}</span>
                <h3 className="heading">{r.title}</h3>
                <p className="copy">{r.copy}</p>
                <p className="ev__time">{r.time}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="ev__sec cream" aria-labelledby="rules">
        <div className="grid12">
          <h2 id="rules" className="display">Before you come</h2>
          <div className="ev__cols">
            <List title="Rules" items={e.rules} />
            <List title="Bring" items={e.bring} />
            <List title={workshop ? "What you learn" : "How it is judged"} items={e.judged} />
          </div>
        </div>
      </section>
    </>
  );
}
