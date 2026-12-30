import { Layers } from 'lucide-react'

export function Brand() {
  return (
    <div className="brand">
      <span>
        <Layers size={24} strokeWidth={2} />
      </span>
      <div>
        WorkFlow<small>Manager</small>
      </div>
    </div>
  )
}
