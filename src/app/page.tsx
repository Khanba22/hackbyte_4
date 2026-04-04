import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen overflow-x-hidden bg-gradient-to-b from-white to-gray-100">
      <div className="container mx-auto px-4 py-16 overflow-y-auto">
        {/* Hero Section */}
        <div className="text-center mb-16">
          <h1 className="text-6xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-teal-500 drop-shadow-sm">
            No-Code Node
          </h1>
          <p className="text-xl text-gray-700 max-w-2xl mx-auto">
            A powerful visual MongoDB schema designer and API generator. Build your backend without writing code.
          </p>
        </div>

        {/* Features Section */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <FeatureCard 
            title="Visual Schema Design"
            description="Design your MongoDB schemas visually with an intuitive drag-and-drop interface."
            icon="🎨"
          />
          <FeatureCard 
            title="Auto-Generated APIs"
            description="Get fully functional CRUD APIs automatically generated from your schema design."
            icon="⚡"
          />
          <FeatureCard 
            title="TypeScript Support"
            description="Generate type-safe MongoDB models with TypeScript interfaces and validations."
            icon="📝"
          />
        </div>

        {/* CTA Button */}
        <div className="text-center mb-24">
          <Link 
            href="/workspace"
            className="inline-flex items-center px-8 py-4 text-lg font-semibold rounded-full bg-blue-600 hover:bg-blue-700 transition-colors text-white shadow-lg hover:shadow-xl transform hover:-translate-y-1"
          >
            Launch Workspace
            <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </Link>
        </div>

        {/* Developers Section
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-16">
          <h2 className="text-3xl font-bold text-center mb-12 text-gray-800">Meet the Team</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <TeamMember
              name="John Doe"
              role="Lead Developer"
              image="/avatars/john.jpg"
              github="johndoe"
              linkedin="johndoe"
            />
            <TeamMember
              name="Jane Smith"
              role="Backend Architect"
              image="/avatars/jane.jpg"
              github="janesmith"
              linkedin="janesmith"
            />
            <TeamMember
              name="Mike Johnson"
              role="UI/UX Designer"
              image="/avatars/mike.jpg"
              github="mikej"
              linkedin="mikejohnson"
            />
          </div>
        </div> */}
      </div>
    </main>
  );
}

function FeatureCard({ title, description, icon }: { title: string; description: string; icon: string }) {
  return (
    <div className="p-8 rounded-xl bg-white shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1">
      <div className="text-4xl mb-4">{icon}</div>
      <h3 className="text-xl font-semibold mb-2 text-gray-800">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

