import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/lib/utils'

export function Tabs(props: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root {...props} />
}

export function TabsList({ className, ...props }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn('flex gap-1 rounded-lg p-1 border flex-wrap overflow-x-auto', className)}
      style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }}
      {...props}
    />
  )
}

export function TabsTrigger({ className, style, ...props }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-all',
        // active: always white text on indigo bg — readable in both modes
        'data-[state=active]:bg-indigo-600 data-[state=active]:text-white data-[state=active]:shadow-md',
        // inactive: use CSS var for readable text in both modes
        'data-[state=inactive]:hover:bg-black/5',
        className
      )}
      style={{ color: 'var(--text-1)', ...style }}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn('mt-4 outline-none', className)} {...props} />
}
