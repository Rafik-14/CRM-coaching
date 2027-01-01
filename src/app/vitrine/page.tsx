import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Info } from "lucide-react";
import { JgCheckbox, JgField, JgLoader, JgLoginPreview, JgOfferSelector, JgSwitch, JgTooltipButton } from "@/components/jg/jg-ui";
import { Container } from "@/components/site/ui";

/**
 * Review page for the new JG® components (ideas from uiverse.io, rebuilt in the brand).
 * Staging and local only: on the live site (VERCEL_ENV or APP_ENV = production) it does not exist.
 */
export const metadata: Metadata = {
  title: "Vitrine des composants",
  robots: { index: false, follow: false },
};

function Block({ n, title, text, source, children, navy = false }: { n: string; title: string; text: string; source?: string; children: React.ReactNode; navy?: boolean }) {
  return (
    <section className={navy ? "jgx-on-navy bg-[var(--jg-navy)] py-16" : "py-16"} aria-labelledby={`b${n}`}>
      <Container>
        <p className={`font-heading text-[11px] font-semibold tracking-[0.24em] uppercase ${navy ? "text-[var(--jg-gold)]" : "text-[var(--jg-gold-ink)]"}`}>{n}</p>
        <h2 id={`b${n}`} className={`mt-2 font-heading text-[26px] font-light ${navy ? "text-[var(--jg-ivory)]" : "text-[var(--jg-navy)]"}`}>
          {title}
        </h2>
        <p className={`mt-2 max-w-2xl text-[15px] leading-relaxed ${navy ? "text-[var(--jg-ivory)]/85" : "text-[var(--jg-anthracite)]"}`}>
          {text}
          {source && (
            <>
              {" "}
              <a href={source} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                Idée d’origine
              </a>
            </>
          )}
        </p>
        <div className="mt-8">{children}</div>
      </Container>
    </section>
  );
}

export default function VitrinePage() {
  if (process.env.VERCEL_ENV === "production" || process.env.APP_ENV === "production") notFound();

  return (
    <main className="bg-[var(--jg-ivory)]">
      <header className="border-b border-[var(--jg-light-gray)] py-14">
        <Container>
          <p className="font-heading text-[11px] font-semibold tracking-[0.24em] text-[var(--jg-gold-ink)] uppercase">Staging · à valider</p>
          <h1 className="mt-3 font-heading text-[40px] leading-tight font-extralight text-[var(--jg-navy)]">Vitrine des composants JG®</h1>
          <p className="mt-3 max-w-2xl text-[16px] leading-relaxed text-[var(--jg-anthracite)]">
            Nouveaux boutons, champs, cases et animations, aux couleurs JG® (bleu marine, or), sans dégradé ni 3D. Survolez, cliquez, utilisez le clavier (Tab). Rien n’est encore utilisé sur le site : chaque élément sera
            placé seulement après votre accord.
          </p>
        </Container>
      </header>

      <Block n="01" title="Boutons sur fond clair" text="Pour les actions principales du site (Réserver, Découvrir, Commencer le test)." source="https://uiverse.io/gharsh11032000/foolish-sloth-90">
        <div className="flex flex-wrap items-center gap-5">
          <button type="button" className="jgx-btn jgx-btn-fill">
            Réserver un échange <ArrowRight size={15} aria-hidden />
          </button>
          <button type="button" className="jgx-btn jgx-btn-shine">
            Commencer le test
          </button>
          <button type="button" className="jgx-btn jgx-btn-press">
            Je réserve
          </button>
          <button type="button" className="jgx-link">
            Découvrir la méthode <ArrowRight size={14} aria-hidden />
          </button>
        </div>
      </Block>

      <Block n="02" navy title="Boutons sur fond bleu marine" text="Les mêmes, pour le haut des pages et l’entrée du Révélateur." source="https://uiverse.io/SupportHotline/odd-wasp-42">
        <div className="flex flex-wrap items-center gap-5">
          <button type="button" className="jgx-btn jgx-btn-fill">
            Réserver un échange
          </button>
          <button type="button" className="jgx-btn jgx-btn-shine">
            Je commence l’expérience
          </button>
          <button type="button" className="jgx-btn jgx-btn-press">
            Je réserve
          </button>
          <button type="button" className="jgx-link">
            En savoir plus <ArrowRight size={14} aria-hidden />
          </button>
        </div>
      </Block>

      <Block n="03" title="Choix de l’accompagnement" text="Trois options, le fond bleu glisse vers celle choisie. Utilisable au clavier (flèches)." source="https://uiverse.io/chase2k25/slimy-chipmunk-97">
        <div className="max-w-xl">
          <JgOfferSelector legend="Quel accompagnement ?" options={["Architecture", "Focus Décisif", "Signature"]} />
        </div>
      </Block>

      <Block n="04" title="Cartes d’accompagnement" text="Au survol, la carte se soulève et le trait doré s’étend sur toute la largeur.">
        <div className="grid gap-5 md:grid-cols-3">
          {[
            ["Architecture Identitaire JG®", "Clarifier qui vous êtes et ce qui compte vraiment."],
            ["Focus Décisif JG®", "Prendre une décision importante avec clarté."],
            ["Parcours Signature JG®", "Un accompagnement complet, à votre rythme."],
          ].map(([t, d]) => (
            <a key={t} href="#b04" className="jgx-card">
              <span className="font-heading text-[17px] font-semibold text-[var(--jg-navy)]">{t}</span>
              <span className="text-[15px] leading-relaxed text-[var(--jg-anthracite)]">{d}</span>
              <span className="jgx-link mt-2 self-start">Découvrir</span>
            </a>
          ))}
        </div>
      </Block>

      <Block n="05" title="Cases à cocher" text="La coche se dessine quand on clique. Pour le consentement des formulaires et les tâches du CRM." source="https://uiverse.io/KhaledMatalkah/tame-owl-66">
        <div className="grid max-w-xl gap-4">
          <JgCheckbox>J’accepte que mes informations soient utilisées pour être recontacté(e).</JgCheckbox>
          <JgCheckbox defaultChecked>Recevoir la lettre d’information</JgCheckbox>
        </div>
      </Block>

      <Block n="06" title="Interrupteurs (CRM → Paramètres)" text="Bleu marine quand c’est activé, bouton doré. Pour les réglages du CRM." source="https://uiverse.io/Galahhad/happy-warthog-87">
        <div className="max-w-xl">
          <JgSwitch label="Réservation en ligne" hint="Les visiteurs peuvent réserver un échange sur le site." defaultOn />
          <JgSwitch label="Rappels de séance par e-mail" hint="Envoyés 24 h et 1 h avant chaque séance." defaultOn />
          <JgSwitch label="Résumé hebdomadaire" hint="Un e-mail chaque lundi avec la semaine à venir." />
        </div>
      </Block>

      <Block n="07" title="Champs de formulaire" text="Le libellé est dans le champ et monte dans la bordure quand on écrit ; un trait doré souligne le champ actif." source="https://uiverse.io/kamehame-ha/lovely-fly-87">
        <div className="grid max-w-xl gap-6">
          <JgField label="Prénom" autoComplete="given-name" />
          <JgField label="Adresse e-mail" type="email" autoComplete="email" hint="Pour vous envoyer la confirmation." />
        </div>
      </Block>

      <Block n="08" title="Chargements" text="Pendant la préparation du rapport PDF, d’un export ou d’un envoi." source="https://uiverse.io/abrahamcalsin/serious-turkey-52">
        <div className="flex flex-wrap items-center gap-14">
          <JgLoader kind="dots" label="Chargement en cours" />
          <JgLoader kind="line" label="Préparation du rapport" />
          <JgLoader kind="ring" label="Envoi en cours" />
        </div>
      </Block>

      <Block n="09" title="Info-bulle" text="Sur les icônes du CRM : s’affiche au survol et au clavier.">
        <JgTooltipButton text="Le contact a confirmé sa séance par e-mail.">
          <Info size={15} aria-hidden /> Séance confirmée
        </JgTooltipButton>
      </Block>

      <Block n="10" title="Carte de connexion" text="Pour la page de connexion du CRM. Aperçu seulement : rien n’est envoyé." source="https://uiverse.io/santhosh_2608/happy-quail-17">
        <JgLoginPreview />
      </Block>
    </main>
  );
}
