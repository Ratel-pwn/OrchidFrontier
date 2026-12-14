import { icon, el, tool, key, tabs, primary, portrait } from './icons'
import { GEAR, HEROES, LESSONS, type Simulation } from './sim'
import { CONTRACTS, Contracts } from './sim/contracts'
import { chart, goal, sites, type Site } from './navigation'
import type { Hud } from './hud'

export type Settings = { volume: number; music: number; sensitivity: number; quality: number }
export const panels = ['map', 'squad', 'gear', 'orders', 'settings', 'archive']
const titles: Record<string, string> = {
  map: '辖区地图',
  squad: '小队成员',
  gear: '装备整备',
  orders: '小队指令',
  settings: '系统设置',
  archive: '行动档案',
  guide: '操作指南',
  pause: '行动暂停',
  credits: '制作与鸣谢',
  reference: '默翎 · 幽兰边境',
  reward: '巡查完成',
}
export const orders = ['follow', 'focus', 'hold'] as const
const labels = ['随行', '集火', '驻守']
const action = (ico: string, name: string, id: string) =>
  `<button class="alt" data-action="${id}">${icon(ico, 20)}${name}</button>`
const option = (text: string, id: string, sel = false) =>
  `<button class="opt ${sel ? 'on' : ''}" data-action="${id}">${text}</button>`
export class Menus {
  current = ''
  pin: Site = 'academy'
  tracking: Site | null = null
  hero = 0
  wheel(index: number) {
    if (this.current !== 'wheel') {
      this.current = 'wheel'
      el('panel').hidden = false
      el('panel').className = 'radial'
      el('panel').innerHTML =
        `<div class="disc">${panels.map((id, i) => `<div class="sector" style="--angle:${i * 60}deg">${icon(id, 31)}${titles[id]}</div>`).join('')}<div id="needle"></div><div id="choice"></div></div>`
    }
    el('panel')
      .querySelectorAll('.sector')
      .forEach((n, i) => n.classList.toggle('chosen', i === index))
    el('needle').style.transform = `rotate(${index * 60}deg)`
    el('needle').hidden = index === -1
    el('choice').textContent = titles[panels[index]] ?? '取消'
  }
  close() {
    this.current = ''
    el('panel').hidden = true
    el('panel').innerHTML = ''
  }
  show(id: string, settings: Settings, g?: Simulation, hud?: Hud, book?: Contracts) {
    this.current = id
    const panel = el('panel')
    panel.hidden = false
    panel.className = id
    const content = () => {
      if (id === 'settings') {
        const slider = (text: string, name: string, value: number, min = 0, max = 100) =>
          `<label>${text}<input type="range" data-slider="${name}" min="${min}" max="${max}" value="${value}"><output>${value}</output></label>`
        return `<div class="options">${slider('主音量', 'volume', settings.volume)}${slider('音乐', 'music', settings.music)}${slider('视角灵敏度', 'sensitivity', settings.sensitivity, 25, 200)}
        <div>画面质量${tabs(['流畅', '标准', '精细'], 'quality', settings.quality)}</div></div>`
      }
      if (id === 'credits')
        return `<div class="copy"><h3>灵数奇缘 · 幽兰边境</h3>
        <p>原作世界观与人物设定　《灵数奇缘》社区</p>
        <p>封面与天空绘图　原项目提供 · ChatGPT 生成</p>
        <p>三维渲染　Three.js</p>
        <div class="row"><a href="https://luv-sense-digital.readthedocs.io/zh-cn/latest/" target="_blank" rel="noopener">项目白皮书 ↗</a><a href="https://luv-sense-digital.readthedocs.io/zh-cn/latest/community/licencing.html" target="_blank" rel="noopener">社区资产授权 ↗</a></div></div>`
      if (id === 'reference') return '<img class="original" src="./art/cover.png" alt="默翎与学院外镇">'
      if (id === 'guide') {
        const keys = [
          ['W A S D', '按视角方向移动'],
          ['鼠标', '转动视角，站定时环视角色'],
          ['左键 / 右键', '射击 / 瞄准'],
          ['R', '换弹'],
          ['Shift', '轻按闪避，按住奔跑'],
          ['空格', '闪避'],
          ['E / Q', '战技 / 终结技'],
          ['1 / 2 / 3', '切换角色'],
          ['F', '对话、补给与交互'],
          ['Tab', '按住选方向，松开确认'],
          ['M / J', '地图 / 行动档案'],
          ['B / C', '整备 / 队员'],
          ['V', '小队指令与训练'],
          ['Esc', '暂停或返回'],
          ['X', '切换肩侧'],
          ['方向键', '未锁定鼠标时转向'],
          ['H', '隐藏或显示界面'],
          ['F11', '切换全屏'],
        ]
        return `<div class="guideGrid">${keys.map(([k, t]) => `<div>${key(k)}${t}</div>`).join('')}</div>`
      }
      if (!g || !book || !hud) return ''
      const h = HEROES[this.hero],
        p = g.player,
        a = g.partner
      if (id === 'pause')
        return `<div class="pauseMenu">${primary('继续行动', 'back')}${action('guide', '操作指南', 'guide')}${action('settings', '系统设置', 'settings')}${action('home', '返回标题', 'home')}</div>`
      if (id === 'reward')
        return `<div class="copy rewardText">${icon('orchid', 62)}<h3>北门巡查勋章　× ${g.victories}</h3><p>值勤教官接过录音，在三年前的点名册上，划掉了最后一个问号。</p><p>「这一次，你们两个都回来了。」</p>${primary('返回学院', 'back')}</div>`
      if (id === 'map') {
        const point = sites[this.pin],
          unlock = this.pin !== 'training' && g.unlocked.includes(this.pin)
        const details = {
          academy: '在前庭向值勤教官接取、交付巡查委托。',
          market: '在药铺前的玉色标记处恢复全队生命与弹药。',
          training: '命中亮靶，示范一次战术，部署后由伙伴在近敌时执行。',
          valley: '穿过北境关，前往双环中继台。',
          ruins: '山谷东面的断桥遗址。留意巨环下的守卫。',
        }
        const points = (Object.keys(sites) as Site[])
          .map((k) => {
            const pt = sites[k]
            return `<button class="mark ${k === this.pin ? 'on' : ''}" style="left:${(100 * (pt.x + 41)) / 132}%;top:${(100 * (pt.z + 108)) / 156}%" data-action="pin:${k}">${icon(k === 'training' ? 'aim' : g.unlocked.includes(k) ? 'pin' : 'lock', 18)}${pt.name}</button>`
          })
          .join('')
        return `<div class="mapLayout"><div class="atlas"><canvas id="chart" width="660" height="780"></canvas>${points}</div>
          <div class="mapInfo"><h3>${point.name}</h3><p>${details[this.pin]}</p>
          <p>距你 ${Math.round(Math.hypot(p.x - point.x, p.z - point.z))} 米</p>
          ${action('aim', this.tracking === this.pin ? '取消追踪' : '追踪地点', 'track:' + this.pin)}
          ${this.pin === 'training' ? '' : unlock && !g.combat ? primary('传送', 'tp:' + this.pin) : `<p>${g.combat ? '战斗中无法传送' : '首次抵达后解锁传送'}</p>`}
          </div></div>`
      }
      if (id === 'gear')
        return `<div class="loadout">${GEAR.map(
          (slot, i) => `<div><h3>${icon(['flash', 'gear', 'star'][i])} ${slot.name}</h3>
        ${slot.options.map((o, j) => option(`<strong>${o.name}</strong><small>${o.desc}</small>`, 'equip:' + i + ':' + j, g.gear[i] === j)).join('')}</div>`,
        ).join('')}</div>
        <div class="stats">${HEROES[p.hero].name}　 生命 ${p.maxHp}　 伤害 ${g.stats.damage}　 弹量 ${g.stats.maxAmmo}　 移速 ${g.stats.speed.toFixed(1)} m/s　 冷却 ×${g.stats.cooldown}</div>`
      if (id === 'squad')
        return `<div class="roster"><div>${HEROES.map((o, i) => option(`${portrait(i)}<strong>${o.name}</strong><small>${p.hero === i ? '出战' : a.hero === i ? '伙伴' : '待命'}</small>`, 'select:' + i, this.hero === i)).join('')}</div>
        <div class="bio"><h3>${h.name}　<small>${h.role}</small></h3><p>${key('E')} ${h.e}　${h.eCd} 秒</p><p>${h.eDesc}</p><p>${key('Q')} ${h.q}　${h.qCd} 秒</p><p>${h.qDesc}</p>
        ${p.hero === this.hero ? '<p class="gold">当前出战</p>' : primary('切换出战', 'switch:' + this.hero)}</div></div>`
      if (id === 'orders')
        return `<div class="copy"><h3>${HEROES[a.hero].name}　·　伙伴指令</h3>
        ${tabs(labels, 'order', orders.indexOf(a.order))}
        <p>${['跟随你移动，主动迎击近处的敌人。', '优先攻击你刚命中的目标。', '留在当前位置，警戒附近的敌人。'][orders.indexOf(a.order)]}</p>
        <h3>训练场</h3>
        <p>${g.training.learned ? `已部署「${LESSONS[g.training.learned]}」　触发 ${g.training.triggers} 次` : '命中亮靶，再示范射击、战技或闪避。按 F 部署后，伙伴会在 16 米内发现敌人时使用这招。'}</p>
        <p>${g.training.log.slice(-2).join('　')}</p>${action('aim', this.tracking === 'training' ? '取消追踪' : '追踪训练场', 'track:training')}</div>`
      if (id === 'archive')
        return `<div class="copy"><h3>北境巡查　·　${g.stage === 'roam' ? '自由巡览' : '勋章 ' + g.victories + '　击败 ' + g.kills}</h3><p>${g.objective.title}　${g.objective.detail}</p>
        ${CONTRACTS.map(
          (
            c,
          ) => `<div class="contract"><h3>${c.title}　<small>${book.progress(c.id)} / ${c.points.length}</small></h3>
        <p>${book.done(c.id) ? c.story : c.summary}</p>
        ${book.done(c.id) ? '' : action('pin', book.active?.id === c.id ? '暂停追踪' : '追踪委托', 'contract:' + c.id)}</div>`,
        ).join('')}</div>`
      return ''
    }
    panel.innerHTML = `<article class="sheet"><header><h2>${icon(id, 30)}${titles[id]}</h2>${tool('close', '返回', 'back')}</header><div class="body">${content()}</div></article>`
    if (g && hud && book && id === 'map')
      chart(el('chart') as HTMLCanvasElement, hud.map, g, goal(g, book, this.tracking), false)
  }
}
