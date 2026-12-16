/**
 * Reference solutions, used only by tests to prove every test case in the
 * bank is right. Not shipped to the coding room.
 */
export const REFERENCE_JS: Record<string, string> = {
  "fizz-buzz": `function fizzBuzz(n){const o=[];for(let i=1;i<=n;i++)o.push(i%15===0?"FizzBuzz":i%3===0?"Fizz":i%5===0?"Buzz":String(i));return o;}`,
  "two-sum": `function twoSum(nums,target){const m=new Map();for(let i=0;i<nums.length;i++){if(m.has(target-nums[i]))return [m.get(target-nums[i]),i];m.set(nums[i],i);}return [];}`,
  "valid-parentheses": `function isValid(s){const st=[],p={")":"(","]":"[","}":"{"};for(const c of s){if("([{".includes(c))st.push(c);else if(st.pop()!==p[c])return false;}return st.length===0;}`,
  palindrome: `function isPalindrome(s){const t=s.toLowerCase().replace(/[^a-z0-9]/g,"");return t===[...t].reverse().join("");}`,
  "first-unique": `function firstUniqChar(s){const c={};for(const ch of s)c[ch]=(c[ch]||0)+1;for(let i=0;i<s.length;i++)if(c[s[i]]===1)return i;return -1;}`,
  "binary-search": `function search(nums,target){let lo=0,hi=nums.length-1;while(lo<=hi){const mid=(lo+hi)>>1;if(nums[mid]===target)return mid;if(nums[mid]<target)lo=mid+1;else hi=mid-1;}return -1;}`,
  "move-zeroes": `function moveZeroes(nums){const a=nums.filter(x=>x!==0);return a.concat(Array(nums.length-a.length).fill(0));}`,
  "stock-profit": `function maxProfit(prices){let lo=Infinity,b=0;for(const p of prices){lo=Math.min(lo,p);b=Math.max(b,p-lo);}return b;}`,
  "climbing-stairs": `function climbStairs(n){let a=1,b=1;for(let i=0;i<n;i++)[a,b]=[b,a+b];return a;}`,
  "max-subarray": `function maxSubArray(nums){let cur=nums[0],best=nums[0];for(let i=1;i<nums.length;i++){cur=Math.max(nums[i],cur+nums[i]);best=Math.max(best,cur);}return best;}`,
  "longest-substring": `function lengthOfLongestSubstring(s){const last=new Map();let start=0,best=0;for(let i=0;i<s.length;i++){if(last.has(s[i])&&last.get(s[i])>=start)start=last.get(s[i])+1;last.set(s[i],i);best=Math.max(best,i-start+1);}return best;}`,
  "merge-intervals": `function merge(iv){const s=[...iv].sort((a,b)=>a[0]-b[0]),o=[];for(const [a,b] of s){if(o.length&&a<=o[o.length-1][1])o[o.length-1][1]=Math.max(o[o.length-1][1],b);else o.push([a,b]);}return o;}`,
  "product-except-self": `function productExceptSelf(nums){const n=nums.length,o=Array(n).fill(1);let l=1;for(let i=0;i<n;i++){o[i]=l;l*=nums[i];}let r=1;for(let i=n-1;i>=0;i--){o[i]*=r;r*=nums[i];}return o.map(x=>x===0?0:x);}`,
  "group-count": `function numIslands(g){let c=0;const R=g.length,C=R?g[0].length:0,seen=g.map(r=>r.map(()=>false));const fill=(r,k)=>{if(r<0||k<0||r>=R||k>=C||seen[r][k]||g[r][k]!=="1")return;seen[r][k]=true;fill(r+1,k);fill(r-1,k);fill(r,k+1);fill(r,k-1);};for(let r=0;r<R;r++)for(let k=0;k<C;k++)if(g[r][k]==="1"&&!seen[r][k]){c++;fill(r,k);}return c;}`,
};

export const REFERENCE_PY: Record<string, string> = {
  "fizz-buzz": "def fizz_buzz(n):\n    return ['FizzBuzz' if i % 15 == 0 else 'Fizz' if i % 3 == 0 else 'Buzz' if i % 5 == 0 else str(i) for i in range(1, n + 1)]\n",
  "two-sum": "def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], i]\n        seen[x] = i\n",
  "valid-parentheses": "def is_valid(s):\n    st, p = [], {')': '(', ']': '[', '}': '{'}\n    for c in s:\n        if c in '([{':\n            st.append(c)\n        elif not st or st.pop() != p[c]:\n            return False\n    return not st\n",
  palindrome: "def is_palindrome(s):\n    t = [c for c in s.lower() if c.isalnum()]\n    return t == t[::-1]\n",
  "first-unique": "from collections import Counter\ndef first_uniq_char(s):\n    c = Counter(s)\n    for i, ch in enumerate(s):\n        if c[ch] == 1:\n            return i\n    return -1\n",
  "binary-search": "def search(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n",
  "move-zeroes": "def move_zeroes(nums):\n    a = [x for x in nums if x != 0]\n    return a + [0] * (len(nums) - len(a))\n",
  "stock-profit": "def max_profit(prices):\n    lo, best = float('inf'), 0\n    for p in prices:\n        lo = min(lo, p)\n        best = max(best, p - lo)\n    return best\n",
  "climbing-stairs": "def climb_stairs(n):\n    a, b = 1, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n",
  "max-subarray": "def max_sub_array(nums):\n    cur = best = nums[0]\n    for x in nums[1:]:\n        cur = max(x, cur + x)\n        best = max(best, cur)\n    return best\n",
  "longest-substring": "def length_of_longest_substring(s):\n    last, start, best = {}, 0, 0\n    for i, c in enumerate(s):\n        if last.get(c, -1) >= start:\n            start = last[c] + 1\n        last[c] = i\n        best = max(best, i - start + 1)\n    return best\n",
  "merge-intervals": "def merge(intervals):\n    out = []\n    for a, b in sorted(intervals):\n        if out and a <= out[-1][1]:\n            out[-1][1] = max(out[-1][1], b)\n        else:\n            out.append([a, b])\n    return out\n",
  "product-except-self": "def product_except_self(nums):\n    n = len(nums)\n    out = [1] * n\n    left = 1\n    for i in range(n):\n        out[i] = left\n        left *= nums[i]\n    right = 1\n    for i in range(n - 1, -1, -1):\n        out[i] *= right\n        right *= nums[i]\n    return out\n",
  "group-count": "def num_islands(grid):\n    seen = set()\n    def fill(r, c):\n        stack = [(r, c)]\n        while stack:\n            r, c = stack.pop()\n            if (r, c) in seen or r < 0 or c < 0 or r >= len(grid) or c >= len(grid[0]) or grid[r][c] != '1':\n                continue\n            seen.add((r, c))\n            stack += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]\n    count = 0\n    for r in range(len(grid)):\n        for c in range(len(grid[r])):\n            if grid[r][c] == '1' and (r, c) not in seen:\n                count += 1\n                fill(r, c)\n    return count\n",
};
