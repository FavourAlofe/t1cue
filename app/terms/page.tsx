import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { REPO_ISSUES_URL } from "@/lib/legal";

export const metadata: Metadata = { title: "Terms of Use — T1Cue" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use">
      <LegalSection title="Agreement">
        <p>
          By using T1Cue you agree to these terms. If you don&apos;t agree, please
          don&apos;t use it. If you are under the age of majority where you live, a
          parent or guardian must agree for you.
        </p>
      </LegalSection>

      <LegalSection title="Not medical advice or a medical device">
        <p>
          T1Cue is a timing, food and journal tool. It doesn&apos;t diagnose, treat,
          monitor or predict any condition, and it isn&apos;t licensed or approved
          by Health Canada, the FDA or any other regulator. It never calculates or
          recommends insulin doses. Follow your own care plan, and ask your health
          care team before changing anything about your treatment.
        </p>
      </LegalSection>

      <LegalSection title="Emergencies">
        <p>
          Don&apos;t rely on T1Cue in an emergency. For severe low or high blood
          sugar, or if you feel unsafe, call 911 or your local emergency number.
        </p>
      </LegalSection>

      <LegalSection title="Timers and reminders can fail">
        <p>
          Alerts work only while T1Cue is open. A locked phone, silent mode, low
          battery, a closed tab or a browser setting can delay or stop them. Always
          use a second method, such as a phone alarm, for anything that affects your
          health.
        </p>
      </LegalSection>

      <LegalSection title="Nutrition values can be wrong">
        <p>
          Photo estimates are made by AI and can be far off. Food databases contain
          mistakes and gaps. Check labels or a food scale before you use any number
          for a health decision.
        </p>
      </LegalSection>

      <LegalSection title="Fair use">
        <p>
          Don&apos;t overload, attack or resell the service, get around its limits,
          or upload anything illegal or photos of people without their permission.
        </p>
      </LegalSection>

      <LegalSection title="Data sources">
        <p>
          Food data comes from USDA FoodData Central and{" "}
          <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">
            Open Food Facts
          </a>
          , whose database is available under the{" "}
          <a
            href="https://opendatacommons.org/licenses/odbl/1-0/"
            target="_blank"
            rel="noreferrer"
          >
            Open Database License
          </a>
          . Neither endorses T1Cue.
        </p>
      </LegalSection>

      <LegalSection title="No warranty, and limits on liability">
        <p>
          T1Cue is free and provided “as is”, without warranties of any kind. It may
          change, lose data or stop working. To the fullest extent the law allows,
          its developer isn&apos;t liable for any loss or harm from using it or from
          not being able to use it. Nothing here removes rights that the law
          doesn&apos;t let you give up.
        </p>
      </LegalSection>

      <LegalSection title="Other terms">
        <p>
          Our <Link href="/privacy">Privacy Policy</Link> explains how information is
          handled. If these terms change, the date above changes too. Applicable
          Canadian law governs them. For questions,{" "}
          <a href={REPO_ISSUES_URL} target="_blank" rel="noreferrer">
            open an issue on GitHub
          </a>{" "}
          (issues are public).
        </p>
      </LegalSection>
    </LegalPage>
  );
}
