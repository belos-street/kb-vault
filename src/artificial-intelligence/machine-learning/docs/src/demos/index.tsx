import { KvCacheLab } from './kv-cache-lab.tsx'
import { SamplingLab } from './sampling-lab.tsx'

export function Demo({ id }: { id: string }) {
  switch (id) {
    case 'sampling':
      return <SamplingLab />
    case 'kv-cache':
      return <KvCacheLab />
    default:
      return <div className="demo-unknown">未知实验：{id}</div>
  }
}
