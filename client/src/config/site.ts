// Edit this file to change the school's details. Nothing else needs to change.
export const site = {
  productName: 'EduFees',
  schoolName: 'Demo Secondary School',
  phone: '+254 700 000 000',
  email: 'info@edufees.example',
  address: 'P.O. Box 000, Kenya',
  hours: 'Monday to Friday, 8:00 am to 4:00 pm',
  // Shows "demo system" wording in the footer. Set to false for real use.
  showDemoNotice: true,
}

// Demo accounts for trying the system. They match the seed data in the API.
export const demoPassword = 'School@2026'

export interface DemoAccount {
  label: string
  email: string
  portal: 'parent' | 'staff'
}

export const demoAccounts: DemoAccount[] = [
  { label: 'Parent: Jane Kamau (two children)', email: 'jane.kamau@school.test', portal: 'parent' },
  { label: 'Parent: Peter Otieno', email: 'peter.otieno@school.test', portal: 'parent' },
  { label: 'Parent: Grace Wanjiru', email: 'grace.wanjiru@school.test', portal: 'parent' },
  { label: 'Bursar: John Mwangi', email: 'bursar@school.test', portal: 'staff' },
  { label: 'Principal: Mary Njeri', email: 'principal@school.test', portal: 'staff' },
  { label: 'Administrator', email: 'admin@school.test', portal: 'staff' },
]

// Set VITE_SHOW_DEMO_ACCOUNTS="false" in the environment to hide the demo accounts box.
export const showDemoAccounts = import.meta.env.VITE_SHOW_DEMO_ACCOUNTS !== 'false'