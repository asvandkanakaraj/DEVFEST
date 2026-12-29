import { Voices } from "@/components/ui/Voices";
import { days } from "@/content/devfest";

const Letters = ({ text }: { text: string }) => [...text].map((c, i) => <span key={i} data-l>{c}</span>);

/** The markup the timeline plays on: a layer over the glass, moved by timeline-motion.ts. */
export function TimelineLayer({ W, H }: { W: number; H: number }) {
  return (
    <div className="tl" id="timeline-layer">
      <div className="sr-only">
        <h2>Timeline</h2>
        {days.map((d) => <p key={d.title}>{d.title}: {d.copy}</p>)}
      </div>
      <div className="tl__stage" aria-hidden>
        <svg className="tl__svg" viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`}>
          <g className="cal">
            <text className="cal__month v-wide">January</text>
            <text className="cal__year v-tight">2027</text>
            <g className="cal__week">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <text key={d}>{d}</text>)}</g>
            {Array.from({ length: 31 }, (_, i) => (
              <g key={i} className="cal__day">
                <rect />
                <text>{i + 1}</text>
                {i < 19 && <path pathLength={1} />}
              </g>
            ))}
          </g>
          <path className="cal__arrow" d="M0 0 0 22 5.6 17 9.4 25.4 13.4 23.6 9.7 15.5 17 15.2Z" />
          <g className="tl__new">
            <text className="tl__digit" data-new="2">2</text>
            <text className="tl__digit" data-new="1">1</text>
          </g>
        </svg>
        <div className="tl__month"><Letters text="JANUARY" /></div>
        {days.map((d, i) => <p key={d.title} className={`tl__copy tl__copy--${"ab"[i]}`}>{d.copy}</p>)}
      </div>
    </div>
  );
}

/** The same two dates at rest, for reduced motion and browsers without WebGL. */
export function TimelineStill() {
  return (
    <section className="section ink tl-still" aria-label="Timeline">
      <div className="grid12">
        {days.map((d) => (
          <div key={d.title}><h2 className="display"><Voices text={d.title} /></h2><p className="copy">{d.copy}</p></div>
        ))}
      </div>
    </section>
  );
}
