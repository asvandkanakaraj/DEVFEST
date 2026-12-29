import { Title } from "@/components/ui/Title";
import { faq } from "@/content/devfest";

export function Faq() {
  return (
    <section className="section cream faq" id="faq" aria-label="Good to know">
      <div className="grid12">
        <Title lines={["Good to know"]} narrow={["Good to", "know"]} />
        <div className="faq__list">
          {faq.map((f) => (
            <details key={f.q} name="faq">
              <summary className="heading">{f.q}<i aria-hidden /></summary>
              <p className="copy">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
