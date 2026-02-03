'use client';

import { motion } from 'framer-motion';
import { BookOpen, Users, Palette, Target } from 'lucide-react';
import Link from 'next/link';

const features = [
  {
    icon: BookOpen,
    title: 'Share Your Story',
    description: 'Read inspiring recovery stories and share your own journey of overcoming digital addiction.',
    href: '/stories',
    color: 'bg-blue-100 text-blue-600',
  },
  {
    icon: Users,
    title: 'Connect Locally',
    description: 'Exchange books with readers in your city and build meaningful real-world connections.',
    href: '/books',
    color: 'bg-green-100 text-green-600',
  },
  {
    icon: Palette,
    title: 'Showcase Creativity',
    description: 'Share your art, music, writing, and creative expressions with a supportive community.',
    href: '/art',
    color: 'bg-purple-100 text-purple-600',
  },
  {
    icon: Target,
    title: 'Track Your Progress',
    description: 'Set goals, track your screen time, and celebrate milestones on your wellness journey.',
    href: '/dashboard',
    color: 'bg-orange-100 text-orange-600',
  },
];

export function FeaturesSection() {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            How It Works
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            RealMind provides the tools and community support you need to build a healthier relationship with technology.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Link href={feature.href} className="block group">
                <div className="p-6 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors h-full">
                  <div className={`w-14 h-14 rounded-xl ${feature.color} flex items-center justify-center mb-6`}>
                    <feature.icon className="h-7 w-7" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-3 group-hover:text-primary-600 transition-colors">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600">
                    {feature.description}
                  </p>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
