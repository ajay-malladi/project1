'use client';

import { motion } from 'framer-motion';
import { BookOpen, Heart, Clock, Users } from 'lucide-react';

const stats = [
  {
    icon: BookOpen,
    value: '12,456',
    label: 'Books Exchanged',
  },
  {
    icon: Heart,
    value: '3,892',
    label: 'Stories Shared',
  },
  {
    icon: Clock,
    value: '2.4M',
    label: 'Hours Reclaimed',
  },
  {
    icon: Users,
    value: '8,234',
    label: 'Connections Made',
  },
];

export function StatsSection() {
  return (
    <section className="py-16 bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="text-center"
            >
              <stat.icon className="h-8 w-8 mx-auto mb-4 text-primary-400" />
              <div className="text-3xl md:text-4xl font-bold mb-2">
                {stat.value}
              </div>
              <div className="text-gray-400">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
