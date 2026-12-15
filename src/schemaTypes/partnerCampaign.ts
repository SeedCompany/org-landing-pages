import { defineField, defineType, type ValidationContext } from 'sanity';
import { createGeneratedFieldInput } from '~/common/GeneratedFieldInput';

// Partner campaigns define their own donation form (rather than reusing the shared
// DonationFormSchema) so they stay fully typed and independent of that module:
//  - preset-only amounts (no "default value", "hide other", or "minimum")
//  - "What types of donations?" selector controls one-time vs recurring
//  - "Who can give?" selector replaces the complex shared "investor" field

const donationTypeField = defineField({
  name: 'donationType',
  title: 'What types of donations?',
  type: 'string',
  description:
    'Controls whether donors can give one-time, recurring (monthly), or choose between them.',
  options: {
    layout: 'radio',
    list: [
      { title: 'One-time only', value: 'oneTime' },
      { title: 'Recurring (monthly) only', value: 'monthly' },
      { title: 'One-time and recurring', value: 'both' },
    ],
  },
  initialValue: 'oneTime',
});

// A preset-amounts field that is hidden when its cadence isn't offered.
const makePresetsField = (name: string, title: string, hideWhenDonationType: string) =>
  defineField({
    name,
    title,
    type: 'array',
    description:
      'Predefined donation amount buttons. Provide exactly 5, or leave empty to use the defaults.',
    of: [{ type: 'number', validation: (rule) => rule.greaterThan(0) }],
    hidden: ({ parent }) =>
      (parent as { donationType?: string })?.donationType === hideWhenDonationType,
    validation: (Rule) =>
      Rule.custom((amounts: number[] | undefined) => {
        if (!amounts || amounts.length === 0) return true;
        return (
          amounts.length === 5 ||
          'Please provide exactly 5 amounts (or leave empty to use the defaults).'
        );
      }),
  });

// One-time presets hide when only recurring is offered, and vice-versa.
const oneTimePresetsField = makePresetsField(
  'oneTimePresets',
  'One-Time Amount Presets',
  'monthly',
);
const recurringPresetsField = makePresetsField(
  'recurringPresets',
  'Recurring Amount Presets',
  'oneTime',
);

const partnerGiveByMail = defineField({
  name: 'giveByMail',
  title: 'Give by Mail',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({
      name: 'enabled',
      title: 'Enabled',
      type: 'boolean',
      description: 'Show the "give by check" option on the form.',
      initialValue: false,
    }),
    defineField({
      name: 'memo',
      title: 'Memo',
      type: 'string',
      description: 'Optional memo line shown in the "give by check" instructions.',
    }),
    defineField({
      name: 'address',
      title: 'Org Address',
      type: 'reference',
      to: [{ type: 'orgAddress' }],
      description:
        'Select a saved address to show in the "Give by Check" modal. Leave blank to use Seed Company\'s address.',
    }),
  ],
});

const giverTypeField = defineField({
  name: 'giverType',
  title: 'Who can give?',
  type: 'string',
  description:
    'Controls the Individual / Organization options on the form. "Both" lets donors choose; the others lock the form to a single giver type.',
  options: {
    layout: 'radio',
    list: [
      { title: 'Individuals and organizations', value: 'both' },
      { title: 'Individuals only', value: 'individual' },
      { title: 'Organizations only', value: 'organization' },
    ],
  },
  initialValue: 'both',
});

// Flat fields tagged group: 'theme' (not nested in an object), same as other sections.
// Order: hero-related, then body-related, then card-related.
const themeFields = [
  defineField({
    name: 'accentColor',
    title: 'Accent Color',
    type: 'simplerColor',
    group: 'theme',
    options: { colorFormat: 'hex' },
    description:
      'Used for the main "Give Now" button, progress bar, donation amounts, card borders, status badges, and secondary buttons.',
  }),
  defineField({
    name: 'heroBackgroundColor',
    title: 'Hero Background Color',
    type: 'simplerColor',
    group: 'theme',
    options: { colorFormat: 'hex' },
    description: 'Background color of the hero section only.',
  }),
  defineField({
    name: 'heroTextStyle',
    title: 'Hero Text Style',
    type: 'string',
    group: 'theme',
    description: 'Choose whichever reads better against your Hero Background Color.',
    options: {
      layout: 'radio',
      list: [
        { title: 'Light text (for dark backgrounds)', value: 'light' },
        { title: 'Dark text (for light backgrounds)', value: 'dark' },
      ],
    },
    initialValue: 'light',
  }),
  defineField({
    name: 'bodyBackgroundColor',
    title: 'Body Background Color',
    type: 'simplerColor',
    group: 'theme',
    options: { colorFormat: 'hex' },
    description: 'Background color of the page body and FAQ section.',
  }),
  defineField({
    name: 'bodyTextColor',
    title: 'Body Text Color',
    type: 'simplerColor',
    group: 'theme',
    options: { colorFormat: 'hex' },
    description: 'Text color for the About section and the "Unlock a Project" heading.',
  }),
  defineField({
    name: 'cardBackgroundColor',
    title: 'Card Background Color',
    type: 'simplerColor',
    group: 'theme',
    options: { colorFormat: 'hex' },
    description: 'Background color of the donation tier cards.',
  }),
];

const partnerDonationForm = defineField({
  name: 'donationForm',
  title: 'Donation Form',
  type: 'object',
  group: 'donationForm',
  fields: [
    donationTypeField,
    oneTimePresetsField,
    recurringPresetsField,
    partnerGiveByMail,
    giverTypeField,
  ],
});

const ShareTitleInput = createGeneratedFieldInput({
  sourcePath: ['pageTitle'],
  buttonText: 'Generate from page title',
  missingSourceHint: 'Add a Page Title to use this.',
  buildValue: (pageTitle) => pageTitle,
});

const ShareDescriptionInput = createGeneratedFieldInput({
  sourcePath: ['campaignName'],
  buttonText: 'Generate from campaign name',
  missingSourceHint: 'Add a Campaign Name to use this.',
  buildValue: (campaignName) =>
    `See how ${campaignName} is partnering with Seed Company to bring God's word to every language.`,
});

// Share fields only matter once the campaign actually shows share buttons, so they
// stay optional until an editor ticks one.
function requireWithShareButtons(message: string) {
  return (value: string | undefined, context: ValidationContext) => {
    const shareProviders = (context.parent as { shareProviders?: string[] })?.shareProviders;
    if (!shareProviders?.length) return true;
    return Boolean(value?.trim()) || message;
  };
}

const socialShareField = defineField({
  name: 'socialShare',
  title: 'Social Share',
  type: 'object',
  group: 'settings',
  description: 'Controls the share buttons shown on the campaign page.',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({
      name: 'shareProviders',
      title: 'Share Buttons',
      type: 'array',
      description:
        'Select the networks to show. Leave all of them clear to hide the share buttons.',
      of: [{ type: 'string' }],
      options: {
        layout: 'grid',
        list: [
          { title: 'Facebook', value: 'facebook' },
          { title: 'X (Twitter)', value: 'twitter' },
          { title: 'LinkedIn', value: 'linkedin' },
          { title: 'Email', value: 'email' },
        ],
      },
    }),
    defineField({
      name: 'shareTitle',
      title: 'Share Title',
      type: 'string',
      description: 'Press Generate to reuse the Page Title, or write your own.',
      components: { input: ShareTitleInput },
      validation: (Rule) =>
        Rule.custom(requireWithShareButtons('Title required when share buttons are selected.')),
    }),
    defineField({
      name: 'shareDescription',
      title: 'Share Description',
      type: 'text',
      rows: 3,
      description: 'Press Generate for the standard sentence, or write your own.',
      components: { input: ShareDescriptionInput },
      validation: (Rule) =>
        Rule.custom(
          requireWithShareButtons('Description required when share buttons are selected.'),
        ),
    }),
  ],
});

// Salesforce Gift Designation IDs are whitelisted in SeedCompany/seed-ap via the SALESFORCE_DONATION_ALLOWED_GIFT_DESIGNATIONS var.
// Any new values here **MUST** be added to seed-api stacks in SeedCompany/infra first.
const giftDesignationOptions = [{ title: 'All Access Fund', value: '6gdVp000000KblfIAC' }];

const giftDesignationField = defineField({
  name: 'giftDesignationId',
  title: 'Custom Gift Designation',
  type: 'string',
  group: 'salesforce',
  description:
    'Optional. The Salesforce fund that gets the gifts. Leave empty to use the default designation, the Global Translation Fund',
  options: { layout: 'dropdown', list: giftDesignationOptions },
  validation: (Rule) =>
    Rule.custom((designationId: string | undefined) => {
      if (!designationId) return true;
      if (giftDesignationOptions.some((option) => option.value === designationId)) return true;
      return `"${designationId}" is not a known fund. Select a fund from the list, or clear the field.`;
    }),
});

const richTextBlock = {
  type: 'block',
  marks: {
    decorators: [
      { title: 'Strong', value: 'strong' },
      { title: 'Emphasis', value: 'em' },
    ],
    annotations: [
      {
        name: 'link',
        type: 'object',
        title: 'URL',
        fields: [
          {
            title: 'URL',
            name: 'href',
            type: 'url',
          },
          {
            name: 'target',
            type: 'string',
            title: 'Open in new tab',
            options: {
              list: [
                { title: 'Same tab', value: '_self' },
                { title: 'New tab', value: '_blank' },
              ],
              layout: 'radio',
            },
            initialValue: '_self',
          },
        ],
      },
      {
        name: 'textColor',
        title: 'Text Color',
        type: 'textColor',
      },
    ],
  },
};

// The seed-api sanitizes the receiptBody text by removing tags, such as links.
// So updates here may need to be made there as well
const receiptBodyBlock = {
  type: 'block',
  styles: [{ title: 'Normal', value: 'normal' }],
  lists: [],
  marks: {
    decorators: [
      { title: 'Strong', value: 'strong' },
      { title: 'Emphasis', value: 'em' },
    ],
    annotations: [],
  },
};

export default defineType({
  name: 'partnerCampaign',
  title: 'Partner Campaign',
  type: 'document',
  groups: [
    { name: 'hero', title: 'Hero Section' },
    { name: 'content', title: 'Content' },
    { name: 'donationTiers', title: 'Donation Tiers' },
    { name: 'faq', title: 'FAQs' },
    { name: 'donationForm', title: 'Donation Form' },
    { name: 'settings', title: 'Settings' },
    { name: 'salesforce', title: 'Salesforce' },
    { name: 'receipt', title: 'Receipt' },
    { name: 'theme', title: 'Theme' },
  ],
  fields: [
    defineField({
      name: 'campaignName',
      title: 'Campaign Name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      group: 'settings',
      options: {
        source: 'campaignName',
        maxLength: 96,
        slugify: (input) => input.toLowerCase().replace(/\s+/g, '-').slice(0, 96),
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'pageTitle',
      title: 'Page Title',
      type: 'string',
      group: 'settings',
      description: 'Appears in the browser tab and is important for SEO.',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'sfCode',
      title: 'Salesforce Code',
      type: 'string',
      group: 'salesforce',
      description: 'The unique short code for this campaign in Salesforce.',
      validation: (Rule) => Rule.required(),
    }),
    giftDesignationField,
    defineField({
      name: 'campaignStartDate',
      title: 'Campaign Start Date',
      type: 'date',
      group: 'settings',
      description: 'Controls when the donation CTA becomes active.',
    }),
    defineField({
      name: 'campaignEndDate',
      title: 'Campaign End Date',
      type: 'date',
      group: 'settings',
    }),
    defineField({
      name: 'ctaText',
      title: 'CTA Button Text',
      type: 'string',
      group: 'settings',
      description: 'Text shown on the mobile donation button once giving is open.',
      initialValue: 'Ready to Give?',
    }),

    // Hero
    defineField({
      name: 'heading',
      title: 'Heading',
      type: 'array',
      group: 'hero',
      of: [richTextBlock],
    }),
    defineField({
      name: 'subheading',
      title: 'Subheading',
      type: 'string',
      group: 'hero',
    }),
    defineField({
      name: 'heroCopy',
      title: 'Hero Copy',
      type: 'array',
      group: 'hero',
      of: [richTextBlock],
    }),
    defineField({
      name: 'heroImage',
      title: 'Hero Image',
      type: 'image',
      group: 'hero',
      options: { hotspot: true },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'heroImageAlt',
      title: 'Hero Image Alt Text',
      type: 'string',
      group: 'hero',
      validation: (Rule) =>
        Rule.required().min(5).max(100).warning('Alt text should be between 5 and 100 characters'),
    }),
    defineField({
      name: 'logoBackground',
      title: 'Add logo background',
      type: 'boolean',
      group: 'hero',
      description:
        'Places the logo on a light background — helps a dark logo stay legible on the dark hero.',
      initialValue: false,
    }),

    // Video (optional)
    defineField({
      name: 'video',
      title: 'Video',
      type: 'object',
      group: 'content',
      description: 'Optional. If provided, a video player will appear on the page.',
      fields: [
        defineField({
          name: 'src',
          title: 'Video URL',
          type: 'url',
          description:
            'Paste a Vimeo or YouTube link (a normal share link works), or a direct video file URL (.mp4).',
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: 'poster',
          title: 'Poster Image URL',
          type: 'url',
        }),
      ],
    }),

    // Social Share
    socialShareField,

    // Projects section heading
    defineField({
      name: 'projectsHeading',
      title: 'Projects Section Heading',
      type: 'text',
      rows: 2,
      group: 'content',
      description:
        'Heading shown above the opportunity cards. Add a line break to split it across two lines. If left blank, defaults to "Unlock a Project. / Join the Mission.".',
      initialValue: 'Unlock a Project.\nJoin the Mission.',
    }),

    // About Sections
    defineField({
      name: 'aboutSections',
      title: 'About Sections',
      type: 'array',
      group: 'content',
      of: [
        {
          type: 'object',
          name: 'aboutSection',
          title: 'About Section',
          fields: [
            defineField({
              name: 'title',
              title: 'Section Title',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'content',
              title: 'Content',
              type: 'array',
              of: [richTextBlock],
              validation: (Rule) => Rule.required(),
            }),
          ],
        },
      ],
    }),

    // Donation Tiers
    defineField({
      name: 'donationTiers',
      title: 'Donation Tiers',
      type: 'array',
      group: 'donationTiers',
      of: [
        {
          type: 'object',
          name: 'donationTier',
          title: 'Donation Tier',
          fields: [
            defineField({
              name: 'projectHeader',
              title: 'Project Header',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'endAmount',
              title: 'End Amount ($)',
              description:
                "Dollar amount at which this tier is fully funded. The previous tier's End Amount is used as this tier's starting point, so tiers must be ordered lowest to highest in this list.",
              type: 'number',
              validation: (Rule) => Rule.required().min(0),
            }),
            defineField({
              name: 'peopleGroups',
              title: 'Number of People',
              description:
                'Number of additional people this tier alone reaches. Added to the totals of every other funded tier to produce the "People Impacted" counter.',
              type: 'number',
              validation: (Rule) => Rule.required().min(1),
            }),
            defineField({
              name: 'projectsUnlocked',
              title: 'Projects Unlocked',
              description:
                'Number of additional projects this tier alone unlocks. Added to the totals of every other funded tier to produce the "Projects Unlocked" counter.',
              type: 'number',
              validation: (Rule) => Rule.required().min(0),
            }),
            defineField({
              name: 'image',
              title: 'Image',
              type: 'image',
              options: { hotspot: true },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'imageAlt',
              title: 'Image Alt Text',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'projectDescription',
              title: 'Project Description',
              type: 'text',
              description: 'Optional. Longer-form copy shown on the card when provided.',
            }),
            defineField({
              name: 'projectBullets',
              title: 'Project Bullets',
              type: 'array',
              of: [{ type: 'string' }],
            }),
            defineField({
              name: 'hidden',
              title: 'Hidden Until Unlocked',
              type: 'boolean',
              description:
                'If enabled, this tier only appears once the current amount reaches its start amount.',
              initialValue: false,
            }),
            defineField({
              name: 'languageProjects',
              title: 'Language Projects (optional)',
              type: 'object',
              description:
                'Optional. When one or more projects are added, a link appears on this card that opens a modal listing them. Leave empty to hide the link.',
              options: { collapsible: true, collapsed: true },
              // If this section is used at all (heading/link text set), it must contain
              // at least one project.
              validation: (Rule) =>
                Rule.custom(
                  (
                    value:
                      { heading?: string; linkText?: string; projects?: unknown[] } | undefined,
                  ) => {
                    if (!value) return true;
                    const inUse = Boolean(
                      value.heading || value.linkText || value.projects?.length,
                    );
                    if (inUse && !value.projects?.length) {
                      return 'Add at least one project, or clear the heading/link text to remove this section.';
                    }
                    return true;
                  },
                ),
              fields: [
                defineField({
                  name: 'heading',
                  title: 'Modal Heading',
                  type: 'string',
                  description: 'Optional heading shown at the top of the modal.',
                }),
                defineField({
                  name: 'linkText',
                  title: 'Link Text',
                  type: 'string',
                  description:
                    'Optional. Defaults to "Learn more about these specific projects" if left blank.',
                }),
                defineField({
                  name: 'projects',
                  title: 'Projects',
                  type: 'array',
                  of: [
                    {
                      type: 'object',
                      name: 'languageProject',
                      fields: [
                        defineField({
                          name: 'languageName',
                          title: 'Language Name',
                          type: 'string',
                          validation: (Rule) => Rule.required(),
                        }),
                        defineField({
                          name: 'sensitivity',
                          title: 'Sensitivity',
                          type: 'string',
                          options: {
                            layout: 'radio',
                            list: [
                              { title: 'Low', value: 'low' },
                              { title: 'Medium', value: 'medium' },
                              { title: 'High', value: 'high' },
                            ],
                          },
                          validation: (Rule) => Rule.required(),
                        }),
                        defineField({
                          name: 'country',
                          title: 'Country / Region',
                          type: 'string',
                          description:
                            'Optional. Hidden for High sensitivity projects — those display "Sensitive" publicly and never store a country.',
                          // High sensitivity → field hidden so no country is ever entered/stored.
                          // The GROQ query also strips it and the modal shows "Sensitive".
                          hidden: ({ parent }) =>
                            (parent as { sensitivity?: string })?.sensitivity === 'high',
                        }),
                        defineField({
                          name: 'region',
                          title: 'Marketing Region',
                          type: 'string',
                          options: {
                            list: [
                              { title: 'Africa', value: 'Africa' },
                              { title: 'Americas', value: 'Americas' },
                              { title: 'Asia', value: 'Asia' },
                              {
                                title: 'Europe & The Middle East',
                                value: 'Europe & The Middle East',
                              },
                              { title: 'Pacific', value: 'Pacific' },
                            ],
                          },
                          validation: (Rule) => Rule.required(),
                        }),
                        defineField({
                          name: 'milestone',
                          title: 'Milestone',
                          type: 'text',
                          rows: 2,
                          validation: (Rule) => Rule.required(),
                        }),
                        defineField({
                          name: 'amount',
                          title: 'Amount',
                          type: 'number',
                          description: 'Displayed as currency, e.g. $25,000.',
                          validation: (Rule) => Rule.required().min(0),
                        }),
                      ],
                      preview: {
                        select: { title: 'languageName', subtitle: 'region' },
                      },
                    },
                  ],
                }),
              ],
            }),
          ],
        },
      ],
    }),

    // FAQs
    defineField({
      name: 'faqs',
      title: 'FAQs',
      type: 'array',
      group: 'faq',
      of: [
        {
          type: 'object',
          name: 'faq',
          title: 'FAQ',
          fields: [
            defineField({
              name: 'template',
              title: 'FAQ Template',
              type: 'string',
              options: {
                list: [
                  { title: 'Accordion', value: 'faqAccordion' },
                  { title: 'Grid', value: 'faqGrid' },
                  { title: 'List', value: 'faqList' },
                ],
                layout: 'radio',
              },
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'question',
              title: 'Question',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'answer',
              title: 'Answer',
              type: 'array',
              of: [richTextBlock],
            }),
          ],
        },
      ],
    }),

    partnerDonationForm,

    // Receipt
    defineField({
      name: 'receiptBody',
      title: 'Receipt Body Copy',
      type: 'array',
      group: 'receipt',
      description: 'Optional. Custom thank-you message shown on the donation receipt email.',
      of: [receiptBodyBlock],
    }),

    defineField({
      name: 'receiptImage',
      title: 'Receipt Image',
      type: 'image',
      group: 'receipt',
      description: 'Optional. Custom image shown on the donation receipt email.',
      fields: [
        defineField({
          name: 'caption',
          title: 'Caption',
          type: 'string',
          description: 'Used as the alt text for the image in the receipt email.',
          validation: (Rule) => Rule.required().min(5).max(100),
        }),
      ],
    }),

    ...themeFields,
  ],
});
