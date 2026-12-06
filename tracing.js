/* Direction-independent perimeter coverage. All valid ink survives lifting. */
(function (root) {
  'use strict';
  class PerimeterTrace {
    constructor(corners) {
      this.corners = corners;
      this.edges = corners.map((a, i) => {
        const b = corners[(i + 1) % corners.length];
        return { a, b, dx: b.x - a.x, dy: b.y - a.y, length: Math.hypot(b.x - a.x, b.y - a.y) };
      });
      this.reset();
    }
    reset() {
      this.coverage = this.edges.map(e => new Uint8Array(Math.max(40, Math.ceil(e.length / 9))));
      this.completedEdges = this.edges.map(() => false);
      this.active = false; this.previous = null; this.cursor = null;
    }
    get edge() { return this.completedEdges.filter(Boolean).length; }
    get complete() { return this.completedEdges.every(Boolean); }
    get fraction() { return this.coverage.reduce((sum, bins) => sum + bins.reduce((a, b) => a + b, 0) / bins.length, 0) / this.edges.length; }
    project(point) {
      let best = null;
      this.edges.forEach((e, index) => {
        const t = Math.max(0, Math.min(1, ((point.x - e.a.x) * e.dx + (point.y - e.a.y) * e.dy) / (e.length * e.length)));
        const x = e.a.x + e.dx * t, y = e.a.y + e.dy * t;
        const distance = Math.hypot(point.x - x, point.y - y);
        if (!best || distance < best.distance) best = { edge: index, t, x, y, distance };
      });
      return best;
    }
    begin(point, tolerance) {
      if (this.complete || this.active) return false;
      const p = this.project(point);
      if (p.distance > tolerance) return false;
      this.active = true; this.previous = point; this.cursor = p;
      return true;
    }
    move(point, tolerance) {
      if (!this.active || this.complete) return { finishedEdges: [] };
      const previous = this.previous;
      this.previous = point;
      const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
      if (!distance) return { finishedEdges: [] };
      const steps = Math.min(1000, Math.max(1, Math.ceil(distance / Math.min(4, tolerance * .2))));
      const samples = [];
      // Validate the whole real pointer segment: a diagonal across the book adds no ink.
      for (let i = 0; i <= steps; i++) {
        const p = this.project({ x: previous.x + (point.x - previous.x) * i / steps, y: previous.y + (point.y - previous.y) * i / steps });
        if (p.distance > tolerance) { this.cursor = null; return { finishedEdges: [] }; }
        samples.push(p);
      }
      const touched = new Set();
      for (const p of samples) {
        const bins = this.coverage[p.edge];
        const radius = Math.min(tolerance * .18 / this.edges[p.edge].length, .018);
        const first = Math.max(0, Math.floor((p.t - radius) * bins.length));
        const last = Math.min(bins.length - 1, Math.floor((p.t + radius) * bins.length));
        for (let i = first; i <= last; i++) bins[i] = 1;
        touched.add(p.edge);
      }
      this.cursor = samples[samples.length - 1];
      const finishedEdges = [];
      for (const index of touched) {
        const bins = this.coverage[index];
        if (!this.completedEdges[index] && bins.reduce((a, b) => a + b, 0) / bins.length >= .975) {
          this.completedEdges[index] = true; bins.fill(1); finishedEdges.push(index);
        }
      }
      return { finishedEdges, complete: this.complete };
    }
    lift() {
      this.active = false; this.previous = null; this.cursor = null;
    }
    segments() {
      const segments = [];
      this.coverage.forEach((bins, index) => {
        const edge = this.edges[index];
        for (let i = 0; i < bins.length; i++) {
          if (!bins[i]) continue;
          const start = i;
          while (i + 1 < bins.length && bins[i + 1]) i++;
          const point = t => ({ x: edge.a.x + edge.dx * t, y: edge.a.y + edge.dy * t });
          segments.push([point(start / bins.length), point((i + 1) / bins.length)]);
        }
      });
      return segments;
    }
  }
  root.PerimeterTrace = PerimeterTrace;
  class CircleTrace {
    constructor(center, radius) { this.center = center; this.radius = radius; this.reset(); }
    reset() { this.bins = new Uint8Array(240); this.completedEdges = [false,false,false,false]; this.active = false; this.previous = null; this.cursor = null; }
    get edge() { return this.completedEdges.filter(Boolean).length; }
    get fraction() { return this.bins.reduce((a,b)=>a+b,0) / this.bins.length; }
    get complete() { return this.completedEdges[3]; }
    project(point) {
      const dx=point.x-this.center.x,dy=point.y-this.center.y;
      let angle=Math.atan2(dy,dx);if(angle<0)angle+=Math.PI*2;
      return {x:this.center.x+this.radius*Math.cos(angle),y:this.center.y+this.radius*Math.sin(angle),angle,distance:Math.abs(Math.hypot(dx,dy)-this.radius)};
    }
    begin(point,tolerance) {
      if(this.complete||this.active)return false;const p=this.project(point);if(p.distance>tolerance)return false;
      this.active=true;this.previous=point;this.cursor=p;return true;
    }
    move(point,tolerance) {
      if(!this.active||this.complete)return {finishedEdges:[]};
      const previous=this.previous;this.previous=point;
      const distance=Math.hypot(point.x-previous.x,point.y-previous.y),samples=[];
      const steps=Math.min(1000,Math.max(1,Math.ceil(distance/Math.min(4,tolerance*.2))));
      for(let i=0;i<=steps;i++){
        const p=this.project({x:previous.x+(point.x-previous.x)*i/steps,y:previous.y+(point.y-previous.y)*i/steps});
        if(p.distance>tolerance){this.cursor=null;return {finishedEdges:[]};}samples.push(p);
      }
      for(const p of samples){const index=Math.floor(p.angle/(Math.PI*2)*this.bins.length);for(let offset=-1;offset<=1;offset++)this.bins[(index+offset+this.bins.length)%this.bins.length]=1;}
      this.cursor=samples[samples.length-1];
      const finishedEdges=[],fraction=this.fraction;
      for(let i=0;i<4;i++)if(!this.completedEdges[i]&&fraction>=[.25,.5,.75,.975][i]){this.completedEdges[i]=true;finishedEdges.push(i);}
      if(this.complete)this.bins.fill(1);
      return {finishedEdges,complete:this.complete};
    }
    lift(){this.active=false;this.previous=null;this.cursor=null;}
    segments(){
      const segments=[];
      for(let i=0;i<this.bins.length;i++){
        if(!this.bins[i])continue;const start=i;while(i+1<this.bins.length&&this.bins[i+1])i++;
        const points=[];for(let j=start;j<=i+1;j++){const angle=j/this.bins.length*Math.PI*2;points.push({x:this.center.x+this.radius*Math.cos(angle),y:this.center.y+this.radius*Math.sin(angle)});}segments.push(points);
      }return segments;
    }
  }
  root.CircleTrace = CircleTrace;
  if (typeof module !== 'undefined' && module.exports) module.exports = { PerimeterTrace, CircleTrace };
})(typeof window === 'undefined' ? globalThis : window);
