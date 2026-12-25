// The sample problems must be solvable: a known answer for each is judged against its own tests.
import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { judge } from '../judge/judge.js'
import { initSandbox } from '../judge/sandbox.js'
import { contests } from '../scripts/seedData.js'

const solutions = {
  'Quiet hour': 'n,k=map(int,input().split());a=list(map(int,input().split()));s=sum(a[:k]);b=s\nfor i in range(k,n):\n s+=a[i]-a[i-k];b=min(b,s)\nprint(b)',
  'Two parcels': 'n,t=map(int,input().split());seen=set();ok=0\nfor x in map(int,input().split()):\n ok|=t-x in seen;seen.add(x)\nprint("YES" if ok else "NO")',
  'Lift log': 'f=b=0\nfor c in input():\n f+=1 if c=="U" else -1;b=max(b,f)\nprint(b)',
  'Flooded roads': 'from collections import deque\nn,m=map(int,input().split());g=[[] for _ in range(n+1)]\nfor _ in range(m):\n a,b=map(int,input().split());g[a].append(b);g[b].append(a)\nd={1:0};q=deque([1])\nwhile q:\n u=q.popleft()\n for v in g[u]:\n  if v not in d:d[v]=d[u]+1;q.append(v)\nprint(d.get(n,-1))',
  'Paint the stairs': 'a,b=1,2\nfor _ in range(int(input())-1):a,b=b,(a+b)%1000000007\nprint(b)',
  'Broken brackets': 'p={")":"(","]":"[","}":"{"};s=[]\nfor i,c in enumerate(input().strip(),1):\n if c in p:\n  if not s or s.pop()!=p[c]:print(i);break\n else:s.append(c)\nelse:print("UNFINISHED" if s else "OK")',
  'Exact change': 'k,s=map(int,input().split());c=list(map(int,input().split()));I=10**9;d=[0]+[I]*s\nfor i in range(1,s+1):\n for x in c:\n  if x<=i:d[i]=min(d[i],d[i-x]+1)\nprint(-1 if d[s]>=I else d[s])',
  'Fair teams': 'input();a=sorted(map(int,input().split()));print(sum(a[1::2])-sum(a[::2]))',
  'Last bus': 'from bisect import bisect_left\nn,q=map(int,input().split());a=list(map(int,input().split()))\nfor x in map(int,input().split()):\n i=bisect_left(a,x);print(a[i] if i<n else -1)',
  'Longest cheer': 'from itertools import groupby\nprint(max(len(list(g)) for _,g in groupby(input())))',
  'Rice sacks': 'n,q=map(int,input().split());p=[0]\nfor x in map(int,input().split()):p.append(p[-1]+x)\nfor _ in range(q):\n l,r=map(int,input().split());print(p[r]-p[l-1])',
  'Tea stall': 'f=w=0\nfor _ in range(int(input())):\n a,m=map(int,input().split());s=max(a,f);w+=s-a;f=s+m\nprint(w)',
  'Equal rows': 'n=int(input());c=0;i=1\nwhile i*i<=n:\n if n%i==0:c+=1+(i*i!=n)\n i+=1\nprint(c)',
  'Count the ponds': 'r,c=map(int,input().split());g=[list(input()) for _ in range(r)];k=0\nfor i in range(r):\n for j in range(c):\n  if g[i][j]=="#":\n   k+=1;s=[(i,j)]\n   while s:\n    x,y=s.pop()\n    if 0<=x<r and 0<=y<c and g[x][y]=="#":\n     g[x][y]=".";s+=[(x+1,y),(x-1,y),(x,y+1),(x,y-1)]\nprint(k)',
  'Power cuts': 't=0;e=-1\nfor a,b in sorted(tuple(map(int,input().split())) for _ in range(int(input()))):\n t+=max(0,b-max(a,e));e=max(e,b)\nprint(t)',
}

before(initSandbox)

for (const problem of new Set(contests.flatMap((c) => c.problems))) {
  test(problem.title, async () => {
    const result = await judge({
      language: 'py',
      code: solutions[problem.title],
      timeLimitMs: 2000,
      testCases: problem.tests.map(([input, output]) => ({ input, output })),
    })
    assert.equal(result.message, 'Accepted')
  })
}
