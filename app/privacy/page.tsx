import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/legal-page";
import { REPO_ISSUES_URL, VISION_PROVIDER } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy Policy — T1Cue" };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <LegalSection title="The short version">
        <p>
          T1Cue is a free, non-commercial personal project. It has no accounts,
          ads, analytics or tracking cookies. Your logs stay in your browser.
          Information leaves your device only when you load the site, search for a
          food, or choose to send a meal photo.
        </p>
      </LegalSection>

      <LegalSection title="What stays on your device">
        <p>
          Meals, macros, wait times, outcomes, notes, timers, site change dates,
          targets and settings are saved in your browser&apos;s local storage. The
          T1Cue developer can&apos;t see them. They can reveal health information,
          so anyone who can use your browser may be able to read them.
        </p>
        <p>
          They stay until you delete them, clear your browser data, or your
          browser removes them. There is no backup.
        </p>
      </LegalSection>

      <LegalSection title="What is sent, and why">
        <ul>
          <li>
            <strong>Meal photos.</strong> If you agree and then choose a photo, a
            resized copy goes through T1Cue&apos;s server to {VISION_PROVIDER} to
            estimate macros. Resizing removes the photo&apos;s location and camera
            details. T1Cue doesn&apos;t save the photo. {VISION_PROVIDER} says it
            doesn&apos;t train its models on this data by default and may keep it
            for up to 30 days to check for abuse, or longer if the law requires (
            <a
              href="https://developers.openai.com/api/docs/guides/your-data"
              target="_blank"
              rel="noreferrer"
            >
              details
            </a>
            ).
          </li>
          <li>
            <strong>Food searches.</strong> The words you type go through
            T1Cue&apos;s server to USDA FoodData Central and Open Food Facts to find
            matches. Your IP address isn&apos;t passed to them.
          </li>
          <li>
            <strong>Technical data.</strong> T1Cue is hosted by Vercel, which
            processes data such as your IP address, browser type and the pages
            requested to run and protect the site. T1Cue also holds your IP address
            briefly in memory to limit repeated requests.
          </li>
        </ul>
        <p>Your information is never sold or used for advertising.</p>
      </LegalSection>

      <LegalSection title="Where it is processed">
        <p>
          These services may process data in the United States and other countries,
          where local laws apply and authorities may be able to access it.
        </p>
      </LegalSection>

      <LegalSection title="Your choices">
        <ul>
          <li>Skip photos and search, and enter macros by hand.</li>
          <li>Withdraw photo consent at any time in Settings.</li>
          <li>Download your logs as a CSV in Settings.</li>
          <li>Delete everything with “Clear data on this device” in Settings.</li>
        </ul>
        <p>
          Withdrawing consent stops future photos. It can&apos;t recall one that was
          already sent.
        </p>
      </LegalSection>

      <LegalSection title="Children">
        <p>
          T1Cue isn&apos;t directed at children under 13. If you are under the age of
          majority where you live, use it with a parent or guardian.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          Connections are encrypted and service keys stay on the server. No system
          is perfectly secure, so lock any device you use T1Cue on.
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          If this policy changes, the date above changes too. If T1Cue starts
          collecting or sharing more, it will tell you in the app first.
        </p>
      </LegalSection>

      <LegalSection title="Questions or complaints">
        <p>
          Contact the T1Cue developer by{" "}
          <a href={REPO_ISSUES_URL} target="_blank" rel="noreferrer">
            opening an issue on GitHub
          </a>
          . Issues are public, so please don&apos;t include health details. In
          Canada, you can also contact the{" "}
          <a href="https://www.priv.gc.ca" target="_blank" rel="noreferrer">
            Office of the Privacy Commissioner
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
