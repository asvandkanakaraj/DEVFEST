import { Planner } from "@/components/plan/Planner";
import { Title } from "@/components/ui/Title";

/** The timetable, between the events and the questions. */
export function Schedule() {
  return (
    <section className="section ink plan" id="schedule" aria-label="Timetable">
      <div className="grid12"><Planner head={<Title lines={["Plan your two days"]} />} /></div>
    </section>
  );
}
