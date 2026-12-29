type Slot = string
type Link = string | null
type Media = {slot: Slot; alt: string; caption?: string; poster?: Slot}
type Service = {name: string; purpose?: string; technologies?: string[]; repository?: Link; documentation?: Link; demo?: Link}
export interface Project {
  id: string
  slug: string
  name: string
  shortDescription?: string
  description?: string
  category?: string
  status?: string
  problem?: string
  solution?: string
  stack?: string[]
  frontends?: Service[]
  services?: Service[]
  architecture?: Partial<Record<'overview'|'database'|'infrastructure'|'authentication'|
    'authorization'|'multiTenancy'|'microservices'|'realTime'|'security'|'performance'|
    'scalability'|'testing', string>>
  challenges?: string[]
  decisions?: {choice: string; rationale: string}[]
  chapters?: {title: string; body: string; media?: Media[]}[]
  screenshots?: Media[]
  videos?: Media[]
  diagrams?: Media[]
  repositories?: Service[]
  github?: Link
  demo?: Link
  documentation?: Link
  narration?: string[]
}
export interface Narration {
  id: string
  text: string
  route: string
  anchor: string
  trigger: string
  expression?: string
  audio: Slot | null
  durationMs?: number
  wordsMs?: number[]
  visemes?: {atMs:number; shape:string}[]
}
export interface Portfolio {
  profile: Record<string,string>
  navigation: {label:string; href:Link}[]
  social: Record<string,Link>
  pages: Record<string,{title:string; description:string; image?:Slot; sections:string[]}>
  sections: Record<string,{text:string[]; media?:Media[]; narration?:string[]}>
  projects: Project[]
  narration: Narration[]
  terminal: string[]
  assets: {placeholders:boolean; replacements: Record<Slot,string>; github:Link; demo:Link}
}
