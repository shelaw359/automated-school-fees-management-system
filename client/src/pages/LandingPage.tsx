import {
  ArrowRight,
  Bell,
  Calculator,
  CircleCheck,
  ClipboardList,
  Clock,
  Mail,
  MapPin,
  Phone,
  Receipt,
  ShieldCheck,
  Users,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Footer } from '../components/Footer'
import { HeroIllustration } from '../components/illustrations/HeroIllustration'
import { Navbar } from '../components/Navbar'
import { LinkButton } from '../components/ui'
import { site } from '../config/site'

const heroPoints = [
  'All amounts in Kenyan shillings (KSh)',
  'Receipts issued automatically',
  'Works on any phone, and installs like an app',
]

const steps = [
  {
    title: 'The school sets the fees',
    text: 'The bursar sets the fees for each form and term, then creates every student invoice in one step.',
  },
  {
    title: 'Payments are recorded and verified',
    text: 'Each payment is checked before it counts. The balance updates and a numbered receipt is issued straight away.',
  },
  {
    title: 'Parents stay informed',
    text: 'Parents sign in to see every child, every balance and every receipt, and get a reminder while fees are overdue.',
  },
]

const features: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Users,
    title: 'All your children, one login',
    text: 'See each child separately, plus one combined balance across the family.',
  },
  {
    icon: Calculator,
    title: 'Balances calculated for you',
    text: 'The system works out what is owed. No calculators and no manual errors.',
  },
  {
    icon: Receipt,
    title: 'Instant, numbered receipts',
    text: 'A unique receipt is issued the moment a payment is verified.',
  },
  {
    icon: Bell,
    title: 'Fee reminders',
    text: 'Parents with overdue fees get one clear message, at most once a week.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by design',
    text: 'Each parent sees only their own children. Staff see only what their role needs.',
  },
  {
    icon: ClipboardList,
    title: 'A complete record',
    text: 'Every important action is logged, so the school can always show what happened.',
  },
]

const audiences = [
  {
    title: 'Parents',
    text: 'Check balances, payment history and receipts, and read reminders, from your phone.',
  },
  {
    title: 'The bursar',
    text: 'Register families, set fees, record and verify payments, and send reminders.',
  },
  {
    title: 'The principal',
    text: 'See what has been collected and what is outstanding, by form and by stream.',
  },
  {
    title: 'Administrators',
    text: 'Manage staff accounts, the school calendar and the activity log.',
  },
]

function SectionHeading({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{title}</h2>
      {intro && <p className="mt-3 text-lg text-slate-600">{intro}</p>}
    </div>
  )
}

export function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <section id="home" className="bg-blue-800 text-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-20">
            <div>
              <p className="inline-flex rounded-full bg-blue-900/50 px-3 py-1 text-sm font-medium text-blue-100">
                {site.schoolName}
              </p>
              <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight md:text-5xl">
                School fees, clear and up to date
              </h1>
              <p className="mt-4 max-w-xl text-lg text-blue-100">
                See what is owed, what has been paid and every receipt for each of your children,
                any time, without a trip to the school office.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <LinkButton to="/login/parent" variant="light" size="lg">
                  Parent Portal Login <ArrowRight size={18} aria-hidden="true" />
                </LinkButton>
                <LinkButton to="/login/staff" variant="outlineLight" size="lg">
                  Staff Login
                </LinkButton>
              </div>
              <ul className="mt-8 space-y-2 text-sm text-blue-100">
                {heroPoints.map((point) => (
                  <li key={point} className="flex items-center gap-2">
                    <CircleCheck size={18} className="shrink-0 text-teal-300" aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <HeroIllustration className="mx-auto w-full max-w-md" />
          </div>
        </section>

        <section id="about" className="bg-white py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4">
            <SectionHeading
              eyebrow="About EduFees"
              title="One place for the school's fees, and for every family"
              intro="EduFees replaces payment books, hand calculations and paper receipts with one accurate record that the school and parents can both trust."
            />
            <ol className="mt-10 grid gap-6 md:grid-cols-3">
              {steps.map((step, index) => (
                <li key={step.title} className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-800 text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-slate-600">{step.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 rounded-xl bg-teal-50 p-6 md:p-8">
              <h3 className="text-lg font-semibold text-teal-900">Why it matters</h3>
              <p className="mt-2 max-w-3xl text-teal-900">
                Unclear fee records and surprise balances are a common reason learners are sent
                home. By making fees transparent and easy to follow up, EduFees supports UN
                Sustainable Development Goal 4, quality education, and Goal 16, accountable and
                transparent institutions.
              </p>
            </div>
          </div>
        </section>

        <section id="features" className="py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4">
            <SectionHeading
              eyebrow="Features"
              title="Everything the fee office needs, and nothing it doesn't"
            />
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                    <Icon size={22} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-slate-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="audience" className="bg-white py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4">
            <SectionHeading eyebrow="Who it's for" title="A clear view for every role" />
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {audiences.map((audience) => (
                <div key={audience.title} className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                  <h3 className="text-lg font-semibold text-blue-900">{audience.title}</h3>
                  <p className="mt-2 text-slate-600">{audience.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="contact" className="py-16 md:py-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 md:grid-cols-2">
            <div>
              <SectionHeading
                eyebrow="Contact"
                title="Talk to the school office"
                intro="For fee questions, visit or call the school office. If you cannot sign in, ask the school office to reset your password."
              />
              <ul className="mt-8 space-y-4 text-slate-700">
                <li className="flex items-start gap-3">
                  <Phone size={20} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>{site.phone}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Mail size={20} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>{site.email}</span>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin size={20} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>{site.address}</span>
                </li>
                <li className="flex items-start gap-3">
                  <Clock size={20} className="mt-0.5 shrink-0 text-teal-700" aria-hidden="true" />
                  <span>{site.hours}</span>
                </li>
              </ul>
            </div>
            <div className="flex flex-col justify-center rounded-xl bg-blue-800 p-8 text-white">
              <h3 className="text-2xl font-bold">Ready to check a balance?</h3>
              <p className="mt-2 text-blue-100">
                Sign in to see your children's fee accounts, payments and receipts.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <LinkButton to="/login/parent" variant="light" size="lg">
                  Parent Portal Login <ArrowRight size={18} aria-hidden="true" />
                </LinkButton>
                <LinkButton to="/login/staff" variant="outlineLight" size="lg">
                  Staff Login
                </LinkButton>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}