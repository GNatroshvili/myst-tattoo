import type { ComponentProps } from "react";
import { getStudioContact } from "@/lib/studio";
import { whatsappUrl } from "@/lib/whatsapp";

type Props = Omit<ComponentProps<"a">, "href" | "target" | "rel"> & {
  /** typed into the chat, ready to send */
  message?: string;
};

/**
 * A link that opens a WhatsApp chat with the studio, in a new tab: on the
 * number set in the admin panel, or the site's own while none is (lib/studio.ts).
 */
export async function WhatsAppLink({ message, children, ...rest }: Props) {
  const { whatsapp } = await getStudioContact();
  return (
    <a href={whatsappUrl(message, whatsapp)} target="_blank" rel="noopener noreferrer" {...rest}>
      {children}
    </a>
  );
}
