// Not from the `~/sanity` barrel: that also pulls in the Sanity client,
// which @sanity/astro 4 doesn't let the bundler drop from client islands.
import * as portableText from '~/sanity/portableText';
import { Accordion } from './ui';

type PortableText = Parameters<typeof portableText.toHTML>[0];

interface FaqItem {
  question: string | null;
  answer: PortableText;
}

interface FaqAccordionProps {
  faqs: FaqItem[];
  className?: string;
}

export const FaqAccordion = ({ faqs, className }: FaqAccordionProps) => (
  <Accordion.Root className={className}>
    {faqs.map((faq) => {
      if (!faq.question) {
        return null;
      }
      return (
        <Accordion.Item key={faq.question}>
          <Accordion.ItemTrigger>
            {faq.question}
            <Accordion.ItemIndicator>
              <PlusMinusIcon />
            </Accordion.ItemIndicator>
          </Accordion.ItemTrigger>
          <Accordion.ItemContent>
            <Accordion.ItemBody>
              <div dangerouslySetInnerHTML={{ __html: portableText.toHTML(faq.answer) }} />
            </Accordion.ItemBody>
          </Accordion.ItemContent>
        </Accordion.Item>
      );
    })}
  </Accordion.Root>
);

const PlusMinusIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M5 12h14" />
    <path d="M12 5v14" className="group-data-[open]:hidden" />
  </svg>
);
