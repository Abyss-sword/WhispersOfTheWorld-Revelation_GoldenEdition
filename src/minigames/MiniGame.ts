export interface MiniGameEventElements {
  name?: string;
  text?: string;
  [k: string]: unknown;
}

export interface MiniGameEvent<D = unknown> {
  id: string;
  condition?: (data: D) => boolean;
  triggerConfig?: { onlyOnce?: boolean; conflict?: boolean };
  elements: MiniGameEventElements;
  /** 旧数据遗留字段，事件对话结束后不跳转 */
  next?: string;
}

/** 战斗中触发的剧情对话交给宿主（Preact 层）显示 */
export type EventPresenter = (elements: MiniGameEventElements) => void;

/**
 * 小游戏基类。宿主负责提供容器 DOM（HTML_TEMPLATE）、调用 start()，
 * 并通过 onComplete 拿到结果。
 */
export abstract class MiniGame {
  public static readonly HTML_TEMPLATE: string;
  protected scoreElement: HTMLElement | null = null;
  protected gameOverElement: HTMLElement | null = null;
  protected isRunning = false;
  protected score = 0;
  protected events: MiniGameEvent[] = [];
  protected triggeredEvents = new Set<string>();
  private presenter: EventPresenter | null = null;

  constructor(protected onComplete: (gameData: any) => void) {}

  protected abstract init(): void;
  protected abstract gameLoop(): void;
  protected abstract update(): void;
  protected abstract draw(): void;
  public abstract restart(): void;
  protected abstract setupEventListeners(): void;

  setEventPresenter(fn: EventPresenter | null): void {
    this.presenter = fn;
  }

  protected setUIElements(scoreElementId: string, gameOverElementId: string): void {
    this.scoreElement = document.getElementById(scoreElementId);
    this.gameOverElement = document.getElementById(gameOverElementId);
  }

  public setEvents(events: MiniGameEvent[]): void {
    this.events = events || [];
  }

  /** 按顺序检查事件：条件满足即触发；onlyOnce 只触发一次；conflict 在本轮已有事件触发时跳过 */
  protected triggerEvents(_eventType: string, gameData: unknown): void {
    let triggered = 0;
    for (const event of this.events) {
      if (event.triggerConfig?.onlyOnce && this.triggeredEvents.has(event.id)) continue;
      if (event.condition) {
        try {
          if (!event.condition(gameData)) continue;
        } catch (e) {
          console.error('[MiniGame] 事件条件出错', event.id, e);
          continue;
        }
      }
      if (event.triggerConfig?.conflict && triggered > 0) continue;
      if (event.triggerConfig?.onlyOnce) this.triggeredEvents.add(event.id);
      triggered++;
      this.handleEvent(event);
    }
  }

  protected handleEvent(event: MiniGameEvent): void {
    this.presenter?.(event.elements);
  }

  public start(): void {
    this.isRunning = true;
    this.init();
    this.gameLoop();
  }

  protected endGame(): void {
    this.isRunning = false;
    this.gameOverElement?.classList.remove('hidden');
    this.onComplete(this.score);
  }

  protected updateScoreDisplay(): void {
    if (this.scoreElement) this.scoreElement.textContent = `分数: ${this.score}`;
  }

  /** 宿主卸载时调用，停止计时器与动画 */
  public dispose(): void {
    this.isRunning = false;
  }
}
