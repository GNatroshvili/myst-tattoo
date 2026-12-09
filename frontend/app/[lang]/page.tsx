import type { Metadata } from "next";
import { Backdrop } from "@/components/Backdrop";
import { Explore3d } from "@/components/Explore3d";
import { Faq } from "@/components/Faq";
import { FeaturedWorks } from "@/components/FeaturedWorks";
import { Footer } from "@/components/Footer";
import { GiftVouchers } from "@/components/GiftVouchers";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { IdeaSection } from "@/components/IdeaSection";
import { QuickLinks } from "@/components/QuickLinks";
import { StudioReviews } from "@/components/StudioReviews";
import { StudioServices } from "@/components/StudioServices";
import { StudioStats } from "@/components/StudioStats";
import { dictionaryFor, getDictionary } from "@/lib/i18n";
import { hasLocale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/seo";

/** The home page carries the site's own title, as it is, without the studio's name added after it. */
export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { meta } = dictionaryFor(lang);
  return pageMetadata({ lang, path: "/", title: meta.title, description: meta.description, absoluteTitle: true });
}

export default async function HomePage() {
  const { lang, dict } = await getDictionary();

  return (
    <div className="page-ground relative isolate overflow-hidden">
      <Backdrop scope="home" />
      <div className="container-x">
        <Header lang={lang} nav={dict.nav} common={dict.common} switcherLabel={dict.langSwitcher.aria} />
        <main>
          <Hero lang={lang} dict={dict} />
          <QuickLinks lang={lang} t={dict.quickLinks} />
          <StudioStats lang={lang} dict={dict} />
          <StudioServices lang={lang} dict={dict} />
          <FeaturedWorks lang={lang} dict={dict} />
          <Explore3d lang={lang} t={dict.explore3d} />
          <GiftVouchers lang={lang} t={dict.vouchers} />
          <StudioReviews lang={lang} dict={dict} />
          <IdeaSection lang={lang} dict={dict} />
          <Faq lang={lang} dict={dict} />
        </main>
        <Footer lang={lang} dict={dict} home />
      </div>
    </div>
  );
}
