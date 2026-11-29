(() => {
  // ../wt/preact/src/constants.js
  var MODE_HYDRATE = 1 << 5;
  var MODE_SUSPENDED = 1 << 7;
  var INSERT_VNODE = 1 << 2;
  var MATCHED = 1 << 1;
  var REF_DETACHED = 1 << 3;
  var COMPONENT_PROCESSING_EXCEPTION = 1 << 0;
  var COMPONENT_PENDING_ERROR = 1 << 1;
  var COMPONENT_FORCE = 1 << 2;
  var COMPONENT_DIRTY = 1 << 3;
  var RESET_MODE = ~(MODE_HYDRATE | MODE_SUSPENDED);
  var SVG_NAMESPACE = "http://www.w3.org/2000/svg";
  var XHTML_NAMESPACE = "http://www.w3.org/1999/xhtml";
  var MATH_NAMESPACE = "http://www.w3.org/1998/Math/MathML";
  var NULL = null;
  var UNDEFINED = void 0;
  var VNODE_MARKER = /* @__PURE__ */ Symbol.for("pv");
  var EMPTY_OBJ = (
    /** @type {any} */
    {}
  );
  var EMPTY_ARR = [];
  var MATHML_TOKEN_ELEMENTS = /^m(i|n|o|s|text|space)$/;
  var LIS_CANDIDATE = 1 << 4;

  // ../wt/preact/src/util.js
  var isArray = Array.isArray;
  var slice = EMPTY_ARR.slice;
  var assign = Object.assign;
  function removeNode(node) {
    if (node && node.parentNode) node.remove();
  }

  // ../wt/preact/src/diff/catch-error.js
  function _catchError(error, vnode, oldVNode, errorInfo) {
    let component, ctor, handled;
    for (; vnode = vnode.__; ) {
      if ((component = vnode.__c) && (vnode = component.__v) && !(component.__g & COMPONENT_PROCESSING_EXCEPTION)) {
        component.__g |= COMPONENT_FORCE;
        try {
          ctor = component.constructor;
          if (handled = ctor && ctor.getDerivedStateFromError) {
            component.setState(ctor.getDerivedStateFromError(error));
          }
          if (component.componentDidCatch) {
            component.componentDidCatch(error, errorInfo || {});
            handled = 1;
          }
          if (handled && component.__g & COMPONENT_DIRTY) {
            component.__g |= COMPONENT_PENDING_ERROR;
            return;
          }
        } catch (e) {
          error = e;
        }
      }
    }
    resetRenderCount();
    throw error;
  }

  // ../wt/preact/src/options.js
  var options = {
    __e: _catchError
  };
  var options_default = options;

  // ../wt/preact/src/create-element.js
  var vnodeId = 0;
  function createElement(type, props, children) {
    let normalizedProps = {}, key, ref, i2, length = arguments.length;
    for (i2 in props) {
      if (i2 == "key") key = props[i2];
      else if (i2 == "ref" && typeof type != "function") ref = props[i2];
      else normalizedProps[i2] = props[i2];
    }
    if (length > 2) {
      normalizedProps.children = length > 3 ? slice.call(arguments, 2) : children;
    }
    return createVNode(type, normalizedProps, key, ref, NULL);
  }
  function createVNode(type, props, key, ref, original) {
    const vnode = {
      type,
      props,
      key,
      ref,
      __k: NULL,
      __: NULL,
      __b: 0,
      __e: NULL,
      __c: NULL,
      constructor: VNODE_MARKER,
      __v: original || ++vnodeId,
      __i: -1,
      __u: 0
    };
    if (!original && options_default.vnode) options_default.vnode(vnode);
    return vnode;
  }
  function Fragment(props) {
    return props.children;
  }

  // ../wt/preact/src/component.js
  function BaseComponent(props, context) {
    this.props = props;
    this.context = context;
    this.__g = 0;
  }
  BaseComponent.prototype.setState = function(update, callback) {
    let s = this.__s;
    if (!s || s == this.state) {
      s = this.__s = assign({}, this.state);
    }
    if (typeof update == "function") {
      update = update(assign({}, s), this.props);
    }
    if (update) {
      assign(s, update);
    } else {
      return;
    }
    if (this.__v) {
      if (callback) {
        this.__k.push(callback);
      }
      enqueueRender(this);
    }
  };
  BaseComponent.prototype.forceUpdate = function(callback) {
    if (this.__v) {
      this.__g |= COMPONENT_FORCE;
      if (callback) this.__h.push(callback);
      enqueueRender(this);
    }
  };
  BaseComponent.prototype.render = Fragment;
  function getDomSibling(vnode, childIndex) {
    if (childIndex != NULL) {
      let sibling;
      for (; childIndex < vnode.__k.length; childIndex++) {
        sibling = vnode.__k[childIndex];
        if (sibling && sibling.__e) {
          return sibling.__e;
        }
      }
      if (typeof vnode.type != "function" || vnode.props.__P) return NULL;
    }
    return vnode.__ && getDomSibling(vnode.__, vnode.__i + 1);
  }
  var rerenderQueue = [];
  var prevDebounce;
  var rerenderCount = 0;
  function resetRenderCount() {
    rerenderCount = 0;
  }
  function enqueueRender(c) {
    if (!(c.__g & COMPONENT_DIRTY) && (c.__g |= COMPONENT_DIRTY, rerenderQueue.push(c), !rerenderCount++) || prevDebounce != options_default.debounceRendering) {
      prevDebounce = options_default.debounceRendering;
      (prevDebounce || queueMicrotask)(process);
    }
  }
  var depthSort = (a, b) => a.__v.__b - b.__v.__b;
  function process() {
    try {
      let c, l = 1, oldVNode, newVNode, oldDom, parentDom, commitQueue, refQueue;
      while (rerenderQueue.length) {
        if (options_default.__k) options_default.__k();
        if (rerenderQueue.length > l) {
          rerenderQueue.sort(depthSort);
        }
        c = rerenderQueue.shift();
        l = rerenderQueue.length;
        if (c && c.__g & COMPONENT_DIRTY && (parentDom = c.__P)) {
          oldVNode = c.__v;
          oldDom = oldVNode.__e;
          commitQueue = [];
          refQueue = [];
          newVNode = assign({ constructor: VNODE_MARKER }, oldVNode);
          newVNode.__v = oldVNode.__v + 1;
          if (options_default.vnode) options_default.vnode(newVNode);
          diff(
            parentDom,
            newVNode,
            oldVNode,
            c.__n,
            parentDom.namespaceURI,
            oldVNode.__u & MODE_HYDRATE ? [oldDom] : NULL,
            commitQueue,
            oldDom || getDomSibling(oldVNode),
            oldVNode.__u & MODE_HYDRATE,
            refQueue
          );
          newVNode.__v = oldVNode.__v;
          newVNode.__.__k[newVNode.__i] = newVNode;
          commitRoot(commitQueue, newVNode, refQueue);
          oldVNode.__ = oldVNode.__e = NULL;
          if (newVNode.__e != oldDom) {
            while ((newVNode = newVNode.__) && newVNode.__c && !newVNode.props.__P) {
              newVNode.__e = NULL;
              newVNode.__k.some(
                (child) => child && (newVNode.__e = child.__e)
              );
            }
          }
        }
      }
    } finally {
      if (rerenderCount = rerenderQueue.length) {
        (prevDebounce || queueMicrotask)(process);
      }
    }
  }

  // ../wt/preact/src/diff/children.js
  function diffChildren(parentDom, renderResult, newParentVNode, oldParentVNode, globalContext, namespace, excessDomChildren, commitQueue, oldDom, isHydrating, refQueue) {
    let i2, oldVNode, childVNode, newDom, firstChildDom;
    let oldChildren = oldParentVNode.__k || EMPTY_ARR;
    if (!isArray(renderResult)) renderResult = [renderResult];
    let newChildrenLength = renderResult.length;
    oldDom = constructNewChildrenArray(
      newParentVNode,
      renderResult,
      oldChildren,
      oldDom,
      newChildrenLength
    );
    for (i2 = 0; i2 < newChildrenLength; i2++) {
      childVNode = newParentVNode.__k[i2];
      if (childVNode == NULL) continue;
      oldVNode = ~childVNode.__i && oldChildren[childVNode.__i] || EMPTY_OBJ;
      childVNode.__i = i2;
      let result = diff(
        parentDom,
        childVNode,
        oldVNode,
        globalContext,
        namespace,
        excessDomChildren,
        commitQueue,
        oldDom,
        isHydrating,
        refQueue
      );
      newDom = childVNode.__e;
      if (oldVNode.ref != childVNode.ref || oldVNode.__u & REF_DETACHED) {
        if (oldVNode.ref) applyRef(oldVNode.ref, NULL, childVNode, oldVNode);
        if (childVNode.ref) {
          refQueue.push(
            childVNode.ref,
            childVNode.__c || newDom,
            childVNode
          );
        }
      }
      if (oldVNode.__) oldVNode.__ = NULL;
      firstChildDom = firstChildDom || newDom;
      if (childVNode.__u & INSERT_VNODE) {
        oldDom = insert(childVNode, oldDom, parentDom, !oldVNode.__v);
        if (oldVNode.__e) {
          oldVNode.__e = NULL;
        }
      } else if (typeof childVNode.type == "function" && result !== UNDEFINED) {
        oldDom = result;
      } else if (newDom) {
        oldDom = newDom.nextSibling;
      }
      childVNode.__u &= ~(INSERT_VNODE | LIS_CANDIDATE);
    }
    newParentVNode.__e = firstChildDom;
    return oldDom;
  }
  function constructNewChildrenArray(newParentVNode, renderResult, oldChildren, oldDom, newChildrenLength) {
    let i2;
    let childVNode;
    let oldVNode;
    let oldChildrenLength = oldChildren.length, remainingOldChildren = oldChildrenLength;
    let skew = 0;
    let moved = 0;
    let newChildren = newParentVNode.__k = Array(newChildrenLength);
    for (i2 = 0; i2 < newChildrenLength; i2++) {
      childVNode = renderResult[i2];
      if (childVNode == NULL || typeof childVNode == "boolean" || typeof childVNode == "function") {
        newChildren[i2] = NULL;
        continue;
      } else if (typeof childVNode != "object" || childVNode.constructor === String) {
        childVNode = newChildren[i2] = createVNode(NULL, childVNode);
      } else if (isArray(childVNode)) {
        childVNode = newChildren[i2] = createVNode(Fragment, {
          children: childVNode
        });
      } else if (childVNode.constructor === VNODE_MARKER && childVNode.__b) {
        childVNode = newChildren[i2] = createVNode(
          childVNode.type,
          childVNode.props,
          childVNode.key,
          childVNode.ref,
          childVNode.__v
        );
      } else {
        newChildren[i2] = childVNode;
      }
      const skewedIndex = i2 + skew;
      childVNode.__ = newParentVNode;
      childVNode.__b = newParentVNode.__b + 1;
      const matchingIndex = childVNode.__i = findMatchingIndex(
        childVNode,
        oldChildren,
        skewedIndex,
        remainingOldChildren
      );
      oldVNode = NULL;
      if (~matchingIndex) {
        oldVNode = oldChildren[matchingIndex];
        remainingOldChildren--;
        if (oldVNode) {
          oldVNode.__u |= MATCHED;
        }
      }
      if (!oldVNode || !oldVNode.__v && !(oldVNode.__u & MODE_SUSPENDED && oldVNode.__c.__z)) {
        if (!~matchingIndex) {
          if (newChildrenLength > oldChildrenLength) {
            skew--;
          } else if (newChildrenLength < oldChildrenLength) {
            skew++;
          }
        }
        if (typeof childVNode.type != "function") {
          childVNode.__u |= INSERT_VNODE;
        }
      } else {
        childVNode.__u |= LIS_CANDIDATE;
        if (matchingIndex == skewedIndex - 1) {
          skew--;
        } else if (matchingIndex == skewedIndex + 1) {
          skew++;
        } else if (matchingIndex != skewedIndex) {
          if (matchingIndex > skewedIndex) {
            skew--;
          } else {
            skew++;
          }
          moved = 1;
        }
      }
    }
    if (moved) {
      let tails = [];
      let lisLengths = [];
      for (i2 = 0; i2 < newChildrenLength; i2++) {
        childVNode = newChildren[i2];
        if (childVNode && childVNode.__u & LIS_CANDIDATE) {
          skew = 0;
          let hi = tails.length;
          while (skew < hi) {
            const mid = skew + hi >> 1;
            if (tails[mid] < childVNode.__i) {
              skew = mid + 1;
            } else {
              hi = mid;
            }
          }
          tails[skew] = childVNode.__i;
          lisLengths[i2] = skew + 1;
        }
      }
      skew = tails.length;
      while (i2--) {
        if (lisLengths[i2]) {
          if (lisLengths[i2] == skew) {
            skew--;
          } else {
            newChildren[i2].__u |= INSERT_VNODE;
          }
        }
      }
    }
    if (remainingOldChildren) {
      for (i2 = 0; i2 < oldChildrenLength; i2++) {
        oldVNode = oldChildren[i2];
        if (oldVNode && !(oldVNode.__u & MATCHED)) {
          if (oldVNode.__e == oldDom) {
            oldDom = getDomSibling(oldVNode);
          }
          unmount(oldVNode, oldVNode);
        }
      }
    }
    return oldDom;
  }
  function insert(parentVNode, oldDom, parentDom, isMounting) {
    if (typeof parentVNode.type == "function") {
      if (parentVNode.props.__P) return oldDom;
      let node = parentVNode.__u & MODE_SUSPENDED && parentVNode.__c.__z;
      if (node) {
        let end = rangeEnd(node) || node, next;
        if (node != oldDom) {
          if (oldDom && !oldDom.parentNode) {
            oldDom = getDomSibling(parentVNode);
            if (oldDom && !oldDom.parentNode) oldDom = NULL;
          }
          do {
            next = node.nextSibling;
            parentDom.insertBefore(node, oldDom || NULL);
          } while (node != end && (node = next));
        }
        return end.nextSibling;
      }
      let children = parentVNode.__k;
      if (children) {
        for (let i2 = 0; i2 < children.length; i2++) {
          const child = children[i2];
          if (child) {
            child.__ = parentVNode;
            oldDom = insert(child, oldDom, parentDom, false);
          }
        }
      }
      return oldDom;
    } else {
      if (oldDom && !oldDom.parentNode) {
        oldDom = getDomSibling(parentVNode);
        if (oldDom && !oldDom.parentNode) oldDom = NULL;
      }
      let dom = parentVNode.__e;
      let next = oldDom;
      while (next && next.nodeType == 8) next = next.nextSibling;
      if (dom != next) {
        if (!isMounting && parentDom.moveBefore && dom.parentNode) {
          parentDom.moveBefore(dom, oldDom);
        } else {
          parentDom.insertBefore(dom, oldDom || NULL);
        }
      }
      oldDom = dom;
    }
    while ((oldDom = oldDom && oldDom.nextSibling) && oldDom.nodeType == 8 && !oldDom.data.startsWith("$s")) ;
    return oldDom;
  }
  function toChildArray(children, out) {
    out = out || [];
    if (children != NULL && typeof children != "boolean") {
      if (isArray(children)) {
        children.some((child) => {
          toChildArray(child, out);
        });
      } else {
        out.push(children);
      }
    }
    return out;
  }
  function findMatchingIndex(childVNode, oldChildren, skewedIndex, remainingOldChildren) {
    const key = childVNode.key;
    const type = childVNode.type;
    let oldVNode = oldChildren[skewedIndex];
    const matched = oldVNode && !(oldVNode.__u & MATCHED);
    let shouldSearch = (
      // (typeof type != 'function' || type === Fragment || key) &&
      // The ternary keeps this a Smi comparison; `> matched` would compare
      // number to boolean which V8 can't serve from the fast path.
      remainingOldChildren > (matched ? 1 : 0)
    );
    if (oldVNode === NULL && key == NULL || matched && key == oldVNode.key && type == oldVNode.type) {
      return skewedIndex;
    } else if (shouldSearch) {
      let x;
      for (x = skewedIndex - 1; x >= 0; x--) {
        oldVNode = oldChildren[x];
        if (oldVNode && !(oldVNode.__u & MATCHED) && key == oldVNode.key && type == oldVNode.type)
          return x;
      }
      for (x = skewedIndex + 1; x < oldChildren.length; x++) {
        oldVNode = oldChildren[x];
        if (oldVNode && !(oldVNode.__u & MATCHED) && key == oldVNode.key && type == oldVNode.type)
          return x;
      }
    }
    return -1;
  }

  // ../wt/preact/src/diff/props.js
  var EVENT_DISPATCHED = /* @__PURE__ */ Symbol();
  function setStyle(style, key, value) {
    if (value == NULL) value = "";
    if (key[0] == "-") {
      style.setProperty(key, value);
    } else {
      style[key] = value;
    }
  }
  var CAPTURE_REGEX = /(PointerCapture)$|Capture$/i;
  var eventClock = 0;
  function setProperty(dom, name, value, oldValue, namespace) {
    let useCapture;
    if (name == "style") {
      if (typeof value == "string") {
        dom.style.cssText = value;
      } else {
        if (typeof oldValue == "string") {
          dom.style.cssText = oldValue = "";
        }
        if (oldValue) {
          for (name in oldValue) {
            if (!(value && name in value)) {
              setStyle(dom.style, name);
            }
          }
        }
        if (value) {
          for (name in value) {
            if (!oldValue || value[name] !== oldValue[name]) {
              setStyle(dom.style, name, value[name]);
            }
          }
        }
      }
    } else if (name[0] == "o" && name[1] == "n") {
      if (typeof value != "function") value = NULL;
      (dom.__e || (dom.__e = {}))[name] = value;
      if (!value || typeof oldValue != "function") {
        const proxy = eventProxies[name] || (eventProxies[name] = createEventProxy(name));
        (dom.__a || (dom.__a = {}))[name] = eventClock;
        useCapture = name != (name = name.replace(CAPTURE_REGEX, "$1"));
        name = name.slice(2);
        if (name[0] < "a") name = name.toLowerCase();
        if (value) {
          dom.addEventListener(name, proxy, useCapture);
        } else {
          dom.removeEventListener(name, proxy, useCapture);
        }
      }
    } else {
      if (namespace == SVG_NAMESPACE) {
        name = name.replace(/xlink(H|:h)/, "h").replace(/sName$/, "s");
      } else if (name != "width" && name != "height" && name != "href" && name != "list" && name != "form" && // Default value in browsers is `-1` and an empty string is
      // cast to `0` instead
      name != "tabIndex" && name != "download" && name != "rowSpan" && name != "colSpan" && name != "role" && name != "popover" && name in dom) {
        try {
          dom[name] = value == NULL ? "" : value;
          return;
        } catch (e) {
        }
      }
      if (typeof value == "function") return;
      if (value != NULL && (value !== false || name[4] == "-")) {
        dom.setAttribute(name, name == "popover" && value == true ? "" : value);
      } else {
        dom.removeAttribute(name);
      }
    }
  }
  function createEventProxy(name) {
    return function(e) {
      let eventHandler = this.__e;
      if (eventHandler) {
        eventHandler = eventHandler[name];
        if (e[EVENT_DISPATCHED] == NULL) {
          e[EVENT_DISPATCHED] = eventClock++;
        } else if (e[EVENT_DISPATCHED] < this.__a[name]) {
          return;
        }
        return eventHandler(options_default.event ? options_default.event(e) : e);
      }
    };
  }
  var eventProxies = {};

  // ../wt/preact/src/diff/index.js
  function diff(parentDom, newVNode, oldVNode, globalContext, namespace, excessDomChildren, commitQueue, oldDom, isHydrating, refQueue) {
    let tmp, resumed, newType = newVNode.type;
    if (newVNode.constructor !== VNODE_MARKER) return NULL;
    if (oldVNode.__u & MODE_SUSPENDED && // @ts-expect-error This is MODE_HYDRATE or 0
    (isHydrating = oldVNode.__u & MODE_HYDRATE, tmp = oldVNode.__c.__z)) {
      if (newVNode.props !== oldVNode.props && oldVNode.__c.__c) {
        isHydrating = 0;
      }
      newVNode.__u |= MODE_SUSPENDED | isHydrating;
      resumed = excessDomChildren = [];
      if (tmp.nodeType == 8) {
        oldDom = rangeEnd(tmp, excessDomChildren);
      } else {
        excessDomChildren.push(tmp);
      }
      oldDom = excessDomChildren[0] || oldDom;
    }
    if (tmp = options_default.__b) tmp(newVNode);
    outer: if (typeof newType == "function") {
      let oldCommitQueueLength = commitQueue.length, oldRefQueueLength = refQueue.length;
      try {
        let c, oldProps, oldState, snapshot, newProps = newVNode.props;
        const isClassComponent = (tmp = newType.prototype) && tmp.render;
        tmp = newType.contextType;
        const provider = tmp && globalContext[tmp.__c];
        const componentContext = tmp ? provider ? provider.props.value : tmp.__ : globalContext;
        if (c = oldVNode.__c) {
          newVNode.__c = c;
          if (c.__g & COMPONENT_PENDING_ERROR) {
            c.__g |= COMPONENT_PROCESSING_EXCEPTION;
          }
        } else {
          if (isClassComponent) {
            newVNode.__c = c = new newType(newProps, componentContext);
            if (excessDomChildren && (tmp = options_default.__y) && (tmp = tmp(c, excessDomChildren, oldDom, rangeEnd))) {
              oldDom = tmp.pop();
              resumed = excessDomChildren = tmp;
              oldDom = tmp[0] || oldDom;
            }
          } else {
            newVNode.__c = c = new BaseComponent(
              newProps,
              componentContext
            );
            c.constructor = newType;
            c.render = doRender;
          }
          if (provider) provider.sub(c);
          if (!c.state) c.state = {};
          c.__n = globalContext;
          c.__g |= COMPONENT_DIRTY;
          c.__h = [];
          c.__k = [];
        }
        if (isClassComponent) {
          if (!c.__s) c.__s = c.state;
          if (newType.getDerivedStateFromProps) {
            if (c.__s == c.state) {
              c.__s = assign({}, c.__s);
            }
            assign(
              c.__s,
              newType.getDerivedStateFromProps(newProps, c.__s)
            );
          }
        }
        oldProps = c.props;
        oldState = c.state;
        c.__v = newVNode;
        if (!oldVNode.__c) {
          if (isClassComponent && !newType.getDerivedStateFromProps && c.componentWillMount) {
            c.componentWillMount();
          }
          if (isClassComponent && c.componentDidMount) {
            c.__h.push(c.componentDidMount);
          }
        } else {
          if (newProps !== oldProps && isClassComponent && !newType.getDerivedStateFromProps && c.componentWillReceiveProps) {
            c.componentWillReceiveProps(newProps, componentContext);
          }
          if (newVNode.__v == oldVNode.__v && !(c.__g & COMPONENT_DIRTY) || !(c.__g & COMPONENT_FORCE) && c.shouldComponentUpdate && c.shouldComponentUpdate(
            newProps,
            c.__s,
            componentContext
          ) === false) {
            if (newVNode.__v != oldVNode.__v) {
              c.props = newProps;
              c.state = c.__s;
              c.__g &= ~COMPONENT_DIRTY;
            }
            newVNode.__e = oldVNode.__e;
            newVNode.__k = oldVNode.__k;
            newVNode.__k.some((vnode) => {
              if (vnode) vnode.__ = newVNode;
            });
            EMPTY_ARR.push.apply(c.__h, c.__k);
            c.__k = [];
            if (c.__h.length) {
              commitQueue.push(c);
            }
            oldDom = getDomSibling(oldVNode);
            break outer;
          }
          if (c.componentWillUpdate) {
            c.componentWillUpdate(newProps, c.__s, componentContext);
          }
          if (isClassComponent && c.componentDidUpdate) {
            c.__h.push(() => {
              c.componentDidUpdate(oldProps, oldState, snapshot);
            });
          }
        }
        c.context = componentContext;
        c.props = newProps;
        c.__P = parentDom;
        c.__g &= ~COMPONENT_FORCE;
        const renderHook = options_default.__r;
        let remaining = isClassComponent ? 1 : 25;
        do {
          c.__g &= ~COMPONENT_DIRTY;
          if (renderHook) renderHook(newVNode);
          tmp = c.render(c.props, c.state = c.__s, c.context);
        } while (c.__g & COMPONENT_DIRTY && --remaining);
        if (isClassComponent) {
          EMPTY_ARR.push.apply(c.__h, c.__k);
          c.__k = [];
        }
        c.state = c.__s;
        if (c.getChildContext) {
          globalContext = assign({}, globalContext, c.getChildContext());
        }
        if (isClassComponent && oldVNode.__c && c.getSnapshotBeforeUpdate) {
          snapshot = c.getSnapshotBeforeUpdate(oldProps, oldState);
        }
        const renderResult = tmp && tmp.type === Fragment && tmp.key == NULL ? tmp.props.children : tmp;
        if (newProps.__P) {
          tmp = oldDom;
          parentDom = newProps.__P;
          namespace = parentDom.namespaceURI;
          isHydrating = excessDomChildren = NULL;
          if (oldVNode.props && oldVNode.props.__P != parentDom) {
            oldVNode.__k.some((child) => {
              if (child) unmount(child, child);
            });
            oldVNode.__k = NULL;
          }
          oldDom = oldVNode.__k && getDomSibling(oldVNode, 0);
        }
        oldDom = diffChildren(
          parentDom,
          renderResult,
          newVNode,
          oldVNode,
          globalContext,
          namespace,
          excessDomChildren,
          commitQueue,
          oldDom,
          isHydrating,
          refQueue
        );
        if (newProps.__P) {
          newVNode.__e = NULL;
          oldDom = tmp;
        }
        newVNode.__u &= RESET_MODE;
        if (resumed) resumed.some(removeNode);
        if (c.__h.length) {
          commitQueue.push(c);
        }
        if (c.__g & COMPONENT_PROCESSING_EXCEPTION) {
          c.__g &= ~(COMPONENT_PROCESSING_EXCEPTION | COMPONENT_PENDING_ERROR);
        }
      } catch (e) {
        commitQueue.length = oldCommitQueueLength;
        refQueue.length = oldRefQueueLength;
        newVNode.__v = NULL;
        if (isHydrating || excessDomChildren) {
          if (e && e.then) {
            let startMarker, end;
            newVNode.__u |= MODE_SUSPENDED | isHydrating;
            if (excessDomChildren) {
              let i2 = excessDomChildren.indexOf(oldDom || UNDEFINED), child;
              if (!~i2) i2 = excessDomChildren.length;
              while ((child = excessDomChildren[i2 - 1]) && child.nodeType == 8) {
                i2--;
              }
              for (; i2 < excessDomChildren.length; i2++) {
                if (child = excessDomChildren[i2]) {
                  excessDomChildren[i2] = NULL;
                  if (startMarker) {
                    if (child == end) break;
                  } else if (child.nodeType != 8) {
                    break;
                  } else if (child.data.startsWith("$s")) {
                    end = rangeEnd(startMarker = child);
                  }
                }
              }
            }
            if (!startMarker) {
              while (oldDom && oldDom.nodeType == 8 && oldDom.nextSibling) {
                oldDom = oldDom.nextSibling;
              }
              startMarker = oldDom;
            }
            startMarker = newVNode.__c.__z || (newVNode.__c.__z = startMarker);
            if (tmp = rangeEnd(startMarker)) {
              newVNode.__e = startMarker;
              oldDom = tmp;
            } else newVNode.__e = oldDom;
            oldDom = oldDom && oldDom.nextSibling;
          } else if (excessDomChildren) {
            excessDomChildren.some(removeNode);
          }
        } else {
          newVNode.__e = oldVNode.__e;
        }
        if (!newVNode.__k) {
          newVNode.__k = oldVNode.__k || [];
        }
        newVNode.__k.some((vnode) => {
          if (vnode) vnode.__ = newVNode;
        });
        if (!(e && e.then)) markAsForce(newVNode);
        if ((tmp = oldVNode.__c) && tmp.__v != newVNode) {
          (newVNode.__c = tmp).__v = newVNode;
        }
        options_default.__e(e, newVNode, oldVNode);
      }
    } else {
      oldDom = newVNode.__e = diffElementNodes(
        oldVNode.__e,
        newVNode,
        oldVNode,
        globalContext,
        namespace,
        excessDomChildren,
        commitQueue,
        isHydrating,
        refQueue,
        parentDom
      );
    }
    if (tmp = options_default.diffed) tmp(newVNode);
    return oldDom;
  }
  function rangeEnd(start, nodes) {
    if (start && start.nodeType == 8 && start.data.startsWith("$s")) {
      for (let close = start.data[2] == "?" && "/" + start.data; start = start.nextSibling; ) {
        if (start.nodeType == 8) {
          if (close ? start.data == close : start.data.startsWith("/$s"))
            return start;
          if (!close && start.data.startsWith("$s")) {
            if (nodes) nodes.push(start);
            if (!(start = rangeEnd(start, nodes))) return;
          }
        }
        if (nodes) nodes.push(start);
      }
    }
  }
  function markAsForce(vnode) {
    if (vnode) {
      if (vnode.__c) vnode.__c.__g |= COMPONENT_FORCE;
      if (vnode.__k) vnode.__k.some(markAsForce);
    }
  }
  function commitRoot(commitQueue, root, refQueue) {
    for (let i2 = 0; i2 < refQueue.length; ) {
      applyRef(refQueue[i2++], refQueue[i2++], refQueue[i2++]);
    }
    if (options_default.__c) options_default.__c(root, commitQueue);
    commitQueue.some((c) => {
      try {
        commitQueue = c.__h;
        c.__h = [];
        commitQueue.some((cb) => {
          cb.call(c);
        });
      } catch (e) {
        options_default.__e(e, c.__v);
      }
    });
  }
  function diffElementNodes(dom, newVNode, oldVNode, globalContext, namespace, excessDomChildren, commitQueue, isHydrating, refQueue, parentDom) {
    let oldProps = oldVNode.props || EMPTY_OBJ;
    const newProps = newVNode.props;
    const nodeType = (
      /** @type {string} */
      newVNode.type
    );
    let i2;
    let newHtml;
    let oldHtml;
    let newChildren;
    let value;
    let inputValue;
    let checked;
    if (nodeType == "svg") namespace = SVG_NAMESPACE;
    else if (nodeType == "math") namespace = MATH_NAMESPACE;
    else if (!namespace) namespace = XHTML_NAMESPACE;
    if (excessDomChildren) {
      for (i2 = 0; i2 < excessDomChildren.length; i2++) {
        value = excessDomChildren[i2];
        if (value && (nodeType ? value.localName == nodeType : value.nodeType == 3)) {
          dom = value;
          excessDomChildren[i2] = NULL;
          break;
        }
      }
    }
    if (!dom) {
      const doc = parentDom.ownerDocument || document;
      if (!nodeType) {
        return doc.createTextNode(newProps);
      }
      dom = doc.createElementNS(
        namespace,
        nodeType,
        newProps.is ? newProps : parentDom
      );
      if (isHydrating) {
        if (options_default.__m)
          options_default.__m(newVNode, excessDomChildren);
        isHydrating = false;
      }
      excessDomChildren = NULL;
    }
    if (!nodeType) {
      if (oldProps !== newProps && (!isHydrating || dom.data != newProps)) {
        dom.data = newProps;
      }
    } else {
      parentDom = nodeType == "template" && dom.content || dom;
      excessDomChildren = nodeType == "textarea" && newProps.defaultValue != NULL ? NULL : excessDomChildren && slice.call(parentDom.childNodes);
      if (!isHydrating && excessDomChildren) {
        oldProps = {};
        for (i2 = 0; i2 < dom.attributes.length; i2++) {
          value = dom.attributes[i2];
          oldProps[value.name] = value.value;
        }
      }
      for (i2 in oldProps) {
        value = oldProps[i2];
        if (i2 == "dangerouslySetInnerHTML") {
          oldHtml = value;
        } else if (i2 != "children" && !(i2 in newProps) && !(i2 == "value" && "defaultValue" in newProps) && !(i2 == "checked" && "defaultChecked" in newProps)) {
          setProperty(dom, i2, NULL, value, namespace);
        }
      }
      for (i2 in newProps) {
        value = newProps[i2];
        if (i2 == "children") {
          newChildren = value;
        } else if (i2 == "dangerouslySetInnerHTML") {
          newHtml = value;
        } else if (i2 == "value") {
          inputValue = value;
        } else if (i2 == "checked") {
          checked = value;
        } else if ((!isHydrating || typeof value == "function") && oldProps[i2] !== value) {
          setProperty(dom, i2, value, oldProps[i2], namespace);
        }
      }
      if (newHtml) {
        if (!isHydrating && (!oldHtml || newHtml.__html != oldHtml.__html && newHtml.__html != dom.innerHTML)) {
          dom.innerHTML = newHtml.__html;
        }
        newVNode.__k = [];
      } else {
        if (oldHtml) dom.textContent = "";
        if (nodeType == "foreignObject" || namespace == MATH_NAMESPACE && MATHML_TOKEN_ELEMENTS.test(nodeType)) {
          namespace = XHTML_NAMESPACE;
        }
        diffChildren(
          parentDom,
          newChildren,
          newVNode,
          oldVNode,
          globalContext,
          namespace,
          excessDomChildren,
          commitQueue,
          excessDomChildren ? excessDomChildren[0] : oldVNode.__k && getDomSibling(oldVNode, 0),
          isHydrating,
          refQueue
        );
        if (excessDomChildren) excessDomChildren.some(removeNode);
      }
      if (!isHydrating || nodeType == "textarea") {
        i2 = "value";
        if (nodeType == "progress" && inputValue == NULL) {
          dom.removeAttribute(i2);
        } else if (inputValue != UNDEFINED && // #2756 For the <progress>-element the initial value is 0,
        // despite the attribute not being present. When the attribute
        // is missing the progress bar is treated as indeterminate.
        // To fix that we'll always update it when it is 0 for progress elements
        (inputValue !== dom[i2] || nodeType == "progress" && !inputValue)) {
          setProperty(dom, i2, inputValue, oldProps[i2], namespace);
        }
        i2 = "checked";
        if (checked != UNDEFINED && checked != dom[i2]) {
          setProperty(dom, i2, checked, oldProps[i2], namespace);
        }
      }
    }
    return dom;
  }
  function applyRef(ref, value, vnode, owner) {
    try {
      if (typeof ref == "function") {
        if (value) value.__x = ref(value) || 1;
        else if (owner && (owner = owner.__c || owner.__e) && (value = owner.__x)) {
          owner.__x = NULL;
          if (typeof value == "function") value();
          else ref(NULL);
        }
      } else ref.current = value;
    } catch (e) {
      options_default.__e(e, vnode);
    }
  }
  function unmount(vnode, parentVNode, skipRemove) {
    let r, end, nodes;
    if (options_default.unmount) options_default.unmount(vnode);
    if ((r = vnode.ref) && (!r.current || r.current == vnode.__e)) {
      applyRef(r, NULL, parentVNode, vnode);
    }
    if (r = vnode.__c) {
      if (r.componentWillUnmount) {
        try {
          r.componentWillUnmount();
        } catch (e) {
          options_default.__e(e, parentVNode);
        }
      }
      r.__P = r.__n = NULL;
    }
    if (r = vnode.__k) {
      for (let i2 = 0; i2 < r.length; i2++) {
        if (r[i2]) {
          unmount(
            r[i2],
            parentVNode,
            // A portal's children live in another container, so a removed
            // host ancestor doesn't detach them; always remove them.
            typeof vnode.type == "function" ? skipRemove && !vnode.props.__P : true
          );
        }
      }
    }
    if (!skipRemove) {
      if ((r = vnode.__c) && (r = r.__z) && (end = rangeEnd(r, nodes = []))) {
        if (r == vnode.__e) nodes.some(removeNode);
        removeNode(end);
        removeNode(r);
      }
      removeNode(vnode.__e);
    }
    vnode.__e = vnode.__c = vnode.__ = NULL;
  }
  function doRender(props, state, context) {
    return this.constructor(props, context);
  }

  // ../wt/preact/src/render.js
  function render(vnode, parentDom) {
    if (options_default.__) options_default.__(vnode, parentDom);
    if (parentDom.nodeType == 9) {
      parentDom = parentDom.documentElement;
    }
    let isHydrating = vnode && vnode.__u & MODE_HYDRATE;
    let oldVNode = isHydrating ? NULL : parentDom.__k;
    parentDom.__k = createVNode(Fragment, { children: [vnode] });
    let commitQueue = [], refQueue = [];
    diff(
      parentDom,
      // Determine the new vnode tree and store it on the DOM element on
      // our custom `_children` property.
      parentDom.__k,
      oldVNode || EMPTY_OBJ,
      EMPTY_OBJ,
      parentDom.namespaceURI,
      oldVNode ? NULL : parentDom.firstChild ? slice.call(parentDom.childNodes) : NULL,
      commitQueue,
      oldVNode ? oldVNode.__e : parentDom.firstChild,
      // @ts-expect-error we are doing a bit-wise operation so it's either 0 or true
      isHydrating,
      refQueue
    );
    commitRoot(commitQueue, parentDom.__k, refQueue);
    parentDom.__k.props.children = NULL;
  }
  function hydrate(vnode, parentDom) {
    if (vnode && typeof vnode == "object") {
      vnode.__u |= MODE_HYDRATE;
    }
    render(vnode, parentDom);
  }

  // ../wt/preact/src/create-context.js
  var i = 0;
  function createContext(defaultValue) {
    function Context(props) {
      if (!this.getChildContext) {
        let subs = /* @__PURE__ */ new Set();
        let ctx = {};
        ctx[Context.__c] = this;
        this.getChildContext = () => ctx;
        this.shouldComponentUpdate = function(_props) {
          if (this.props.value != _props.value) {
            subs.forEach((c) => {
              c.__g |= COMPONENT_FORCE;
              enqueueRender(c);
            });
          }
        };
        this.sub = (c) => {
          subs.add(c);
          let old = c.componentWillUnmount;
          c.componentWillUnmount = () => {
            subs.delete(c);
            if (old) old.call(c);
          };
        };
      }
      return props.children;
    }
    Context.__c = "__cC" + i++;
    Context.__ = defaultValue;
    Context.Consumer = (props, contextValue) => {
      return props.children(contextValue);
    };
    Context.Provider = Context.Consumer.contextType = Context;
    return Context;
  }

  // ../wt/preact/hooks/src/index.js
  var ObjectIs = Object.is;
  var currentIndex;
  var currentComponent;
  var currentHook = 0;
  var afterPaintEffects = [];
  var unmountCleanups = [];
  var options2 = (
    /** @type {import('./internal').Options} */
    options_default
  );
  var oldBeforeRender = options2.__r;
  var oldAfterDiff = options2.diffed;
  var oldCommit = options2.__c;
  var oldBeforeUnmount = options2.unmount;
  var RAF_TIMEOUT = 35;
  var prevRaf;
  options2.__k = flushUnmountCleanups;
  options2.__r = (vnode) => {
    if (oldBeforeRender) oldBeforeRender(vnode);
    const component = vnode.__c;
    const hooks = component.__hooks;
    if (hooks) {
      if (currentComponent == component) {
        component.__h = [];
      } else {
        hooks.__h.some(invokeCleanup);
        hooks.__h.some(invokeEffect);
      }
      hooks.__h = [];
      hooks.__.some((hookItem) => {
        if (hookItem.__N) {
          hookItem.__ = hookItem.__N;
        }
        hookItem.b = hookItem.__N = void 0;
      });
    }
    currentComponent = component;
    currentIndex = 0;
  };
  options2.diffed = (vnode) => {
    if (oldAfterDiff) oldAfterDiff(vnode);
    const c = vnode.__c;
    if (c && c.__hooks) {
      if (c.__hooks.__h.length) afterPaint(afterPaintEffects.push(c));
      c.__hooks.__.some((hookItem) => {
        if (hookItem.b) hookItem.__H = hookItem.b;
      });
    }
    currentComponent = null;
  };
  options2.__c = (vnode, commitQueue) => {
    commitQueue.some((component) => {
      try {
        component.__h.some(invokeCleanup);
        component.__h = component.__h.filter(
          (cb) => cb.__ ? invokeEffect(cb) : true
        );
      } catch (e) {
        component.__h = [
          () => {
            throw e;
          }
        ];
      }
    });
    if (oldCommit) oldCommit(vnode, commitQueue);
  };
  options2.unmount = (vnode) => {
    if (oldBeforeUnmount) oldBeforeUnmount(vnode);
    const c = vnode.__c;
    if (c && c.__hooks) {
      let hasErrored, errorParent;
      c.__hooks.__.some((s) => {
        try {
          if (s.__P && s.__c) {
            if (errorParent === void 0) {
              errorParent = vnode.__;
              while (errorParent && !(errorParent.__c && errorParent.__c.__P)) {
                errorParent = errorParent.__;
              }
              errorParent = errorParent && errorParent.__c;
            }
            s.__P = errorParent;
            afterPaint(unmountCleanups.push(s));
          } else {
            invokeCleanup(s);
          }
        } catch (e) {
          hasErrored = e;
        }
      });
      c.__hooks = void 0;
      if (hasErrored) options2.__e(hasErrored, c.__v);
    }
  };
  function getHookState(type) {
    const index = currentIndex++;
    if (options2.__h) {
      options2.__h(currentComponent, index, currentHook || type);
    }
    currentHook = 0;
    const hooks = currentComponent.__hooks || (currentComponent.__hooks = {
      __: [],
      __h: []
    });
    return hooks.__[index] || (hooks.__[index] = {});
  }
  function useState(initialState) {
    currentHook = 1;
    return useReducer(invokeOrReturn, initialState);
  }
  function useReducer(reducer, initialState, init) {
    const hookState = getHookState(2);
    hookState.g = reducer;
    if (!hookState.__c) {
      hookState.__ = [
        !init ? invokeOrReturn(void 0, initialState) : init(initialState),
        (action) => {
          const currentValue = (hookState.__N || hookState.__)[0];
          const nextValue = hookState.g(currentValue, action);
          if (!ObjectIs(currentValue, nextValue)) {
            hookState.__N = [nextValue, hookState.__[1]];
            hookState.__c.setState({});
          }
        }
      ];
      hookState.__c = currentComponent;
      if (!currentComponent.__f) {
        currentComponent.__f = true;
        const prevScu = currentComponent.shouldComponentUpdate;
        currentComponent.shouldComponentUpdate = createHookScu(prevScu);
      }
    }
    return hookState.__;
  }
  function createHookScu(prevScu) {
    return function(p, s, c) {
      const hooks = this.__hooks;
      if (!hooks) return true;
      let updatedHook = false;
      let shouldUpdate = this.props != p;
      hooks.__.some((hookItem) => {
        if (hookItem.__N) {
          updatedHook = true;
          if (!ObjectIs(hookItem.__[0], hookItem.__N[0])) {
            shouldUpdate = true;
          }
        }
      });
      if (prevScu) {
        const result = prevScu.call(this, p, s, c);
        return updatedHook ? result || shouldUpdate : result;
      }
      return !updatedHook || shouldUpdate;
    };
  }
  function useEffect(callback, args) {
    const state = getHookState(3);
    if (!options2.__s && argsChanged(state.__H, args)) {
      state.__P = true;
      state.__ = callback;
      state.b = args;
      currentComponent.__hooks.__h.push(state);
    }
  }
  function useRef(initialValue) {
    currentHook = 5;
    return useMemo(() => ({ current: initialValue }), []);
  }
  function useMemo(factory, args) {
    const state = getHookState(7);
    if (argsChanged(state.__H, args)) {
      state.__ = factory();
      state.__H = args;
    }
    return state.__;
  }
  function useContext(context) {
    const provider = currentComponent.context[context.__c];
    const state = getHookState(9);
    state.c = context;
    if (!provider) return context.__;
    if (state.__ == null) {
      state.__ = true;
      provider.sub(currentComponent);
    }
    return provider.props.value;
  }
  function useId() {
    const state = getHookState(11);
    if (!state.__) {
      let root = currentComponent.__v;
      while (!(root.__c || root).__m && root.__) {
        root = root.__;
      }
      root = root.__c || root;
      let mask = root.__m || (root.__m = [0, 0]);
      state.__ = "P" + mask[0] + "-" + mask[1]++;
    }
    return state.__;
  }
  function flushUnmountCleanups(isPaint) {
    let state, deferred = [];
    while (state = unmountCleanups.shift()) {
      try {
        invokeCleanup(state);
      } catch (e) {
        if (isPaint) {
          state = /** @type {any} */
          state.__P;
          options2.__e(e, { __: state && state.__v });
        } else {
          state.__c = () => {
            throw e;
          };
          deferred.push(state);
        }
      }
    }
    unmountCleanups = deferred;
  }
  function flushAfterPaintEffects() {
    let component;
    do {
      flushUnmountCleanups(1);
      while (component = afterPaintEffects.shift()) {
        const hooks = component.__hooks;
        if (!component.__P || !hooks) continue;
        try {
          hooks.__h.some(invokeCleanup);
          hooks.__h.some(invokeEffect);
          hooks.__h = [];
        } catch (e) {
          hooks.__h = [];
          options2.__e(e, component.__v);
        }
      }
    } while (unmountCleanups.length);
  }
  var HAS_RAF = typeof requestAnimationFrame == "function";
  function afterNextFrame(callback) {
    const done = () => {
      clearTimeout(timeout);
      if (HAS_RAF) cancelAnimationFrame(raf);
      setTimeout(callback);
    };
    const timeout = setTimeout(done, RAF_TIMEOUT);
    var raf = HAS_RAF && requestAnimationFrame(done);
  }
  function afterPaint(newQueueLength) {
    if (newQueueLength == 1 || prevRaf != options2.requestAnimationFrame) {
      prevRaf = options2.requestAnimationFrame;
      (prevRaf || afterNextFrame)(flushAfterPaintEffects);
    }
  }
  function invokeCleanup(hook) {
    let cleanup = hook.__c;
    if (typeof cleanup == "function") {
      hook.__c = void 0;
      cleanup();
    }
  }
  function invokeEffect(hook) {
    hook.__c = hook.__();
  }
  function argsChanged(oldArgs, newArgs) {
    return !oldArgs || oldArgs.length != newArgs.length || newArgs.some((arg, index) => !ObjectIs(arg, oldArgs[index]));
  }
  function invokeOrReturn(arg, f) {
    return typeof f == "function" ? f(arg) : f;
  }

  // ../wt/preact/compat/src/util.js
  var assign2 = Object.assign;
  function shallowDiffers(a, b) {
    for (let i2 in a) if (i2 != "__source" && a[i2] !== b[i2]) return true;
    for (let i2 in b) if (i2 != "__source" && !(i2 in a)) return true;
    return false;
  }
  var IS_NON_DIMENSIONAL = /^(-|f[lo].*[^se]$|g.{5,}[^ps]$|z|o[pr]|(W.{5})?[lL]i.*(t|mp)$|an|(bo|s).{4}Im|sca|m.{6}[ds]|ta|c.*[st]$|wido|ini|asp|fill|st)/;

  // ../wt/preact/compat/src/memo.js
  function memo(c, comparer) {
    function shouldUpdate(nextProps) {
      const ref = this.props.ref;
      if (ref != nextProps.ref && ref) {
        typeof ref == "function" ? ref(null) : ref.current = null;
      }
      return comparer ? !comparer(this.props, nextProps) || ref != nextProps.ref : shallowDiffers(this.props, nextProps);
    }
    function Memoed(props) {
      this.shouldComponentUpdate = shouldUpdate;
      return createElement(c, props);
    }
    Memoed.displayName = "Memo(" + (c.displayName || c.name) + ")";
    Memoed.prototype.isReactComponent = true;
    Memoed.type = c;
    return Memoed;
  }

  // ../wt/preact/compat/src/render.js
  var REACT_ELEMENT_TYPE = /* @__PURE__ */ Symbol.for("react.element");
  var MODE_HYDRATE2 = 1 << 5;
  var CAMEL_PROPS = /^(?:accent|alignment|arabic|baseline|cap|clip(?!PathU)|color|dominant|fill|flood|font|glyph(?!R)|horiz|image(?!S)|letter|lighting|marker(?!H|W|U)|overline|paint|pointer|shape|stop|strikethrough|stroke|text(?!L)|transform|underline|unicode|units|v|vector|vert|word|writing|x(?!C))[A-Z]/;
  var CAMEL_REPLACE = /[A-Z0-9]/g;
  var IS_DOM = typeof document < "u";
  var onChangeInputType = (type) => /fil|che|rad/.test(type);
  BaseComponent.prototype.isReactComponent = true;
  [
    "componentWillMount",
    "componentWillReceiveProps",
    "componentWillUpdate"
  ].forEach((key) => {
    Object.defineProperty(BaseComponent.prototype, key, {
      configurable: true,
      get() {
        return this["UNSAFE_" + key];
      },
      set(v) {
        Object.defineProperty(this, key, {
          configurable: true,
          writable: true,
          value: v
        });
      }
    });
  });
  var oldEventHook = options_default.event;
  options_default.event = (e) => {
    if (oldEventHook) e = oldEventHook(e);
    e.persist = () => {
    };
    e.isPropagationStopped = function isPropagationStopped() {
      return this.cancelBubble;
    };
    e.isDefaultPrevented = function isDefaultPrevented() {
      return this.defaultPrevented;
    };
    return e.nativeEvent = e;
  };
  var classNameDescriptorNonEnumberable = {
    configurable: true,
    get() {
      return this.class;
    }
  };
  function normalizeSelect(props, normalizedProps) {
    let selected = normalizedProps.defaultValue != null ? normalizedProps.defaultValue : normalizedProps.multiple && Array.isArray(normalizedProps.value) ? normalizedProps.value : null;
    if (selected != null) {
      normalizedProps.value = toChildArray(props.children).forEach((child) => {
        child.props.selected = normalizedProps.multiple ? selected.indexOf(child.props.value) != -1 : selected == child.props.value;
      });
    }
  }
  function handleDomVNode(vnode) {
    let props = vnode.props, type = vnode.type, normalizedProps = {}, isNonDashedType = type.indexOf("-") == -1;
    for (let i2 in props) {
      let value = props[i2];
      if (i2 == "value" && "defaultValue" in props && value == null || // Emulate React's behavior of not rendering the contents of noscript tags on the client.
      IS_DOM && i2 == "children" && type == "noscript" || i2 == "class" || i2 == "className") {
        continue;
      }
      if (i2 == "style" && value && value.constructor == Object) {
        let cloned;
        for (let key in value) {
          if (typeof value[key] == "number" && !IS_NON_DIMENSIONAL.test(key)) {
            if (!cloned) {
              cloned = value = assign2({}, value);
            }
            value[key] += "px";
          }
        }
      } else if (i2 == "defaultValue" && "value" in props && props.value == null) {
        i2 = "value";
      } else if (i2 == "download" && value === true) {
        value = "";
      } else if (i2 == "translate" && value === "no") {
        value = false;
      } else if (i2[0] == "o" && i2[1] == "n") {
        let lowerCased = i2.toLowerCase();
        if (lowerCased == "ondoubleclick") {
          i2 = "ondblclick";
        } else if (lowerCased == "onchange" && (type == "input" || type == "textarea") && !onChangeInputType(props.type)) {
          lowerCased = i2 = "oninput";
        } else if (lowerCased == "onfocus") {
          i2 = "onfocusin";
        } else if (lowerCased == "onblur") {
          i2 = "onfocusout";
        }
        if (lowerCased == "oninput") {
          i2 = lowerCased;
          if (normalizedProps[i2]) {
            i2 = "oninputCapture";
          }
        }
      } else if (isNonDashedType && i2 != "children" && CAMEL_PROPS.test(i2)) {
        i2 = i2.replace(CAMEL_REPLACE, "-$&").toLowerCase();
      } else if (value === null) {
        value = void 0;
      }
      normalizedProps[i2] = value;
    }
    if (type == "select") normalizeSelect(props, normalizedProps);
    if (props.class && !props.className) {
      normalizedProps.class = props.class;
      Object.defineProperty(
        normalizedProps,
        "className",
        classNameDescriptorNonEnumberable
      );
    } else if (props.className) {
      normalizedProps.class = normalizedProps.className = props.className;
    }
    vnode.props = normalizedProps;
  }
  var oldVNodeHook = options_default.vnode;
  options_default.vnode = (vnode) => {
    if (typeof vnode.type == "string") {
      handleDomVNode(vnode);
    } else if (typeof vnode.type == "function") {
      const shouldApplyRef = "prototype" in vnode.type && vnode.type.prototype.render;
      if ("ref" in vnode.props && shouldApplyRef) {
        vnode.ref = vnode.props.ref;
        delete vnode.props.ref;
      }
      if (vnode.type.defaultProps) {
        let normalizedProps = assign2({}, vnode.props);
        for (let i2 in vnode.type.defaultProps) {
          if (normalizedProps[i2] === void 0) {
            normalizedProps[i2] = vnode.type.defaultProps[i2];
          }
        }
        vnode.props = normalizedProps;
      }
    }
    if (vnode.ref && !("ref" in vnode.props)) {
      Object.defineProperty(vnode.props, "ref", {
        value: vnode.ref,
        configurable: true,
        writable: true
      });
    }
    vnode.$$typeof = REACT_ELEMENT_TYPE;
    if (oldVNodeHook) oldVNodeHook(vnode);
  };

  // ../wt/preact/compat/src/suspense.js
  function initSuspenseHooks() {
    const oldCatchError = options_default.__e;
    options_default.__e = (error, newVNode, oldVNode, errorInfo) => {
      if (error && error.then) {
        let component;
        for (let vnode = newVNode; vnode; vnode = vnode.__) {
          if ((component = vnode.__c) && component.__c) {
            if (component.__z && vnode != newVNode && newVNode.__u & MODE_SUSPENDED) {
              throw error;
            }
            if (oldVNode && !oldVNode.__c)
              newVNode.__c.__hooks = UNDEFINED;
            return component.__c(error, newVNode);
          }
        }
      }
      oldCatchError(error, newVNode, oldVNode, errorInfo);
    };
    options_default.__y = (component, nodes, cursor, end) => {
      if (component.__c) {
        let i2 = nodes.indexOf(cursor), range = [], marker;
        for (i2 = i2 < 0 ? 0 : i2; (marker = nodes[i2++]) === null || marker && marker.nodeType > 6 && !/^\$s[=?!]/.test(marker.data); ) ;
        if (marker && marker.nodeType == 8) {
          range.push(component.h = end(component.__z = marker, range));
          nodes.fill(null, i2 - 1, i2 + range.length);
          return range;
        }
      }
    };
    const oldUnmount = options_default.unmount;
    options_default.unmount = (vnode) => {
      const component = vnode.__c;
      if (component && component.__R) {
        component.__R();
      }
      if (oldUnmount) oldUnmount(vnode);
    };
  }
  function discard(vnode, remove) {
    if (vnode) {
      remove = remove || vnode.props.__P;
      if (vnode.__c) vnode.__c.__P = null;
      else if (vnode.__e) {
        vnode.__e.__e = null;
        if (remove) vnode.__e.remove();
      }
      if (vnode.__k) vnode.__k.some((child) => discard(child, remove));
    }
  }
  function detachedClone(vnode, detachedParent, parentDom) {
    if (vnode) {
      if (vnode.__u & MODE_SUSPENDED && vnode.__c.__c) {
        const copy = assign2({ constructor: VNODE_MARKER }, vnode);
        vnode.__c = vnode.__e = null;
        vnode.__u &= ~MODE_SUSPENDED;
        return copy;
      }
      const hooks = vnode.__c && vnode.__c.__hooks;
      if (hooks) {
        hooks.__.forEach((effect) => {
          if (effect.__P != null) {
            if (typeof effect.__c == "function") effect.__c();
            effect.__c = effect.__H = UNDEFINED;
          }
        });
        hooks.__h = vnode.__c.__h = [];
      }
      if (typeof vnode.type == "string") vnode.__u |= REF_DETACHED;
      vnode = assign2({ constructor: VNODE_MARKER }, vnode);
      if (vnode.__c != null) {
        if (vnode.__c.__P == parentDom) {
          vnode.__c.__P = detachedParent;
        }
        vnode.__c.__g |= COMPONENT_FORCE;
        vnode.__c = vnode.ref = null;
      }
      vnode.__k = vnode.__k && vnode.__k.map(
        (child) => detachedClone(child, detachedParent, parentDom)
      );
    }
    return vnode;
  }
  function removeOriginal(vnode, detachedParent, originalParent) {
    if (vnode && originalParent) {
      vnode.__v = null;
      vnode.__k = vnode.__k && vnode.__k.map(
        (child) => removeOriginal(child, detachedParent, originalParent)
      );
      if (vnode.__c) {
        if (vnode.__c.__P == detachedParent) {
          if (vnode.__e) {
            originalParent.appendChild(vnode.__e);
          }
          vnode.__c.__g |= COMPONENT_FORCE;
          vnode.__c.__P = originalParent;
        }
      }
    }
    return vnode;
  }
  function createSuspense() {
    initSuspenseHooks();
    function Suspense2() {
      this.__u = 0;
      this.a = null;
      this.__b = null;
    }
    Suspense2.prototype = new BaseComponent();
    Suspense2.prototype.__c = function(promise, suspendingVNode) {
      const suspendingComponent = suspendingVNode.__c;
      if (this.a == null) {
        this.a = [];
      }
      this.a.push(suspendingComponent);
      let resolved = false;
      const onResolved = () => {
        if (resolved || !this.__P) return;
        resolved = true;
        suspendingComponent.__R = null;
        onSuspensionComplete();
      };
      suspendingComponent.__R = onResolved;
      const originalParentDom = suspendingComponent.__P;
      suspendingComponent.__P = null;
      if (suspendingComponent == this) {
        discard(suspendingVNode);
        this.__P = originalParentDom;
        suspendingVNode.__k = [];
      }
      const onSuspensionComplete = () => {
        if (!--this.__u) {
          if (this.state.__a) {
            const suspendedVNode = this.state.__a;
            this.__v.__k[0] = removeOriginal(
              suspendedVNode,
              suspendedVNode.__c.__P,
              suspendedVNode.__c.__O
            );
          }
          this.setState({ __a: this.__b = null });
          let suspended;
          while (suspended = this.a.pop()) {
            if (suspended.__n) {
              suspended.__P = originalParentDom;
              suspended.forceUpdate();
            }
          }
        }
      };
      if (!this.__u++ && !(suspendingVNode.__u & MODE_HYDRATE) && // A boundary waiting to hydrate keeps showing the server DOM
      suspendingComponent != this) {
        this.setState({
          __a: this.__b = this.__v.__k[0]
        });
      }
      promise.then(onResolved, onResolved);
    };
    Suspense2.prototype.shouldComponentUpdate = function() {
      return !this.__z;
    };
    Suspense2.prototype.componentWillUnmount = function() {
      this.a = [];
      if (this.state.__a) this.__v.__k[0] = this.state.__a;
    };
    Suspense2.prototype.render = function(props, state) {
      this.__m || (this.__m = [useId(), 0]);
      const marker = this.__z;
      let fallback = state.__a;
      if (marker) {
        this.__m[1] = 0;
        if (marker.data[2] == "?") {
          if (marker.ownerDocument.readyState[0] == "l") {
            throw marker.i || (marker.i = new Promise(
              (resolve) => marker.ownerDocument.addEventListener(
                "DOMContentLoaded",
                marker.__w = resolve
              )
            ));
          }
          marker.data = "$s!";
        }
        fallback = marker.data[2] == "!";
        this.__h.push(() => {
          if (this.__z && !(this.__v.__u & MODE_SUSPENDED)) {
            this.__z = null;
            marker.remove();
            (this.h || marker).remove();
            if (fallback) this.forceUpdate();
          }
        });
      }
      if (this.__b) {
        if (this.__v.__k) {
          const detachedParent = document.createElement("div");
          const detachedComponent = this.__v.__k[0].__c;
          this.__v.__k[0] = detachedClone(
            this.__b,
            detachedParent,
            detachedComponent.__O = detachedComponent.__P
          );
        }
        this.__b = null;
      }
      return [
        createElement(Fragment, null, fallback ? null : props.children),
        fallback && createElement(Fragment, null, props.fallback)
      ];
    };
    return Suspense2;
  }
  var Suspense = /* @__PURE__ */ createSuspense();
  function lazy(loader) {
    let prom;
    let component = null;
    let error;
    let resolved;
    function Lazy(props) {
      if (!prom) {
        prom = loader();
        prom.then(
          (exports) => {
            if (exports) {
              component = exports.default || exports;
            }
            resolved = true;
          },
          (e) => {
            error = e;
            resolved = true;
          }
        );
      }
      if (error) {
        throw error;
      }
      if (!resolved) {
        throw prom;
      }
      return component ? createElement(component, props) : null;
    }
    Lazy.displayName = "Lazy";
    return Lazy;
  }

  // fw/preact.js
  var FW = "preact";
  function mount(vnode, el, hyd) {
    (hyd ? hydrate : render)(vnode, el);
  }

  // scenarios.jsx
  var env = { gates: /* @__PURE__ */ new Map(), lazies: /* @__PURE__ */ new Map() };
  function gate(key) {
    let g = env.gates.get(key);
    if (!g) {
      let res;
      const p = new Promise((r) => res = r);
      g = {
        p,
        done: false,
        open() {
          g.done = true;
          res();
        }
      };
      env.gates.set(key, g);
    }
    return g;
  }
  function read(key) {
    const g = gate(key);
    if (!g.done) throw g.p;
  }
  function Suspends({ server, client, children }) {
    if (false) {
      if (server) read("s:" + server);
    } else if (client) read("c:" + client);
    return children;
  }
  function loadLazy(client) {
    let L = env.lazies.get(client);
    if (!L) {
      L = lazy(
        () => (false ? Promise.resolve() : gate("c:" + client).p).then(() => ({
          default: Counter
        }))
      );
      env.lazies.set(client, L);
    }
    return L;
  }
  function LazyCounter({ client, id }) {
    const L = loadLazy(client);
    return /* @__PURE__ */ createElement(L, { id });
  }
  function Counter({ id }) {
    const [n, setN] = useState(0);
    const ref = useRef();
    useEffect(() => {
      const el = ref.current;
      if (el) el.setAttribute("data-m", (+el.getAttribute("data-m") || 0) + 1);
      else document.documentElement.setAttribute("data-noref", id);
    }, []);
    return /* @__PURE__ */ createElement("button", { ref, id, onClick: () => setN(n + 1) }, id, ":", n);
  }
  var Boundary = ({ fallback, children }) => /* @__PURE__ */ createElement(Suspense, { fallback }, children);
  var Passthrough = ({ children }) => children;
  function ThrowsOnServer({ children }) {
    if (false) throw new Error("server boom");
    return children;
  }
  function ThrowsOnServerLater({ server, children }) {
    if (false) {
      read("s:" + server);
      throw new Error("server boom late");
    }
    return children;
  }
  function ThrowsOnClient({ children }) {
    if (true) throw new Error("client boom");
    return children;
  }
  var ErrorBoundary = class extends BaseComponent {
    constructor(props) {
      super(props);
      this.state = { e: false };
    }
    static getDerivedStateFromError() {
      return { e: true };
    }
    render() {
      return this.state.e ? /* @__PURE__ */ createElement("p", { "data-caught": "" }, "caught") : this.props.children;
    }
  };
  var ClickableSection = class extends BaseComponent {
    constructor(props) {
      super(props);
      this.state = { n: 0 };
    }
    render() {
      return /* @__PURE__ */ createElement("section", { "data-n": this.state.n, onClick: () => this.setState({ n: this.state.n + 1 }) }, this.props.children);
    }
  };
  var TickContext = createContext(0);
  function ShowTick() {
    return /* @__PURE__ */ createElement("em", null, "ctx:", useContext(TickContext));
  }
  function LabelledInput() {
    const id = useId();
    return /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("span", { id }, "L"), /* @__PURE__ */ createElement("input", { "aria-labelledby": id }));
  }
  var MemoSection = memo(({ children }) => /* @__PURE__ */ createElement("section", null, children));
  var fallbackText = (t) => /* @__PURE__ */ createElement("span", { "data-fb": "" }, t);
  var purpleSquare = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10'%3E%3Crect width='10' height='10' fill='purple'/%3E%3C/svg%3E";
  function SuspendsLater({ on }) {
    if (on) read("c:late");
    return /* @__PURE__ */ createElement("b", null, "later");
  }
  var RendersNull = () => null;
  var sharedBoundary = /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" })));
  var reverse = (st) => ({ order: [...st.order].reverse() });
  var scenarios = {
    // --- one boundary, different shapes ---------------------------------
    basic: {
      about: "One boundary streams its counter later, and that counter's code also loads late on the client. The page must end up with both counters hydrated once, in order, after the paragraph.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("p", null, "before"), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "after" }))
    },
    sameTag: {
      about: "A boundary whose fallback and streamed content are both a div with id k, one counter inside the content. After streaming and loading, the page must show the content div (state ok), not the fallback, with counters hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("div", { id: "k", "data-state": "fb", "aria-busy": "true" }, "F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("div", { id: "k", "data-state": "ok" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement("div", { id: "k2" }, /* @__PURE__ */ createElement(Counter, { id: "after" })))
    },
    text: {
      about: "A boundary holds only text, streamed late and loaded late on the client, between other text in a paragraph. The paragraph must read the same as a client render and the following counter must hydrate once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("p", null, "Hello ", /* @__PURE__ */ createElement(Boundary, { fallback: "\u2026" }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, "World")), "!", /* @__PURE__ */ createElement(Counter, { id: "b" }))
    },
    adjText: {
      about: "Text nodes sit on both sides of a boundary whose streamed content is two adjacent text strings. The paragraph must end up with all text in order, with no merged or lost nodes, and the counter hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("p", null, "a", /* @__PURE__ */ createElement(Boundary, { fallback: "f" }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, "b", "c")), "d", /* @__PURE__ */ createElement(Counter, { id: "b" }))
    },
    textLazy: {
      about: "Nothing streams on the server, but a boundary with text content waits on late client code during hydration, between text nodes. The final paragraph must show all the text in order and the counter hydrated once.",
      serverGates: [],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("p", null, "a", /* @__PURE__ */ createElement(Boundary, { fallback: "f" }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, "b")), "c", /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    multiRoot: {
      about: "A boundary streams several roots (counter, text, counter) late, with a two-element fallback, and its client code loads late. All three must replace the fallback in order, before the tail, counters hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("i", null, "f1"), /* @__PURE__ */ createElement("i", null, "f2")) }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "a" }), "text", /* @__PURE__ */ createElement(Counter, { id: "b" }))), /* @__PURE__ */ createElement("i", null, "tail"), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    nullFallback: {
      about: "A boundary with no fallback streams a counter late, with late client code. The page must end with the counter in place before the other counter, both hydrated once, and no leftover fallback.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: null }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    nullContent: {
      about: "A boundary streams nothing visible (null) after a late server gate and a late client gate. The fallback must disappear and leave no content, and the counter after it must hydrate once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, null)), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    emptyPair: {
      about: "Two boundaries with no fallback: the first streams null late, the second streams a counter late and waits on late client code. The page must end with only that counter, then the last counter, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: null }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, null)), /* @__PURE__ */ createElement(Boundary, { fallback: null }, /* @__PURE__ */ createElement(Suspends, { server: "b", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    table: {
      about: "A boundary inside a table body streams a table row late, with late client code, and has a row as fallback. The row must end up in the right place between the other rows, counters hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("table", null, /* @__PURE__ */ createElement("tbody", null, /* @__PURE__ */ createElement("tr", null, /* @__PURE__ */ createElement("td", null, "head")), /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("tr", null, /* @__PURE__ */ createElement("td", null, "f")) }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("tr", null, /* @__PURE__ */ createElement("td", null, /* @__PURE__ */ createElement(Counter, { id: "in" }))))), /* @__PURE__ */ createElement("tr", null, /* @__PURE__ */ createElement("td", null, /* @__PURE__ */ createElement(Counter, { id: "z" })))))
    },
    select: {
      about: "A boundary inside a select element streams two options late, with late client code, with one option as fallback. The select must end up with one, two, three in order, and no fallback option.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("select", null, /* @__PURE__ */ createElement("option", null, "one"), /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("option", null, "loading") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("option", null, "two"), /* @__PURE__ */ createElement("option", null, "three")))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    svg: {
      about: "Two nested boundaries inside an svg stream shapes late (outer on gate a, inner on gate b), each with its own late client code. The svg must end with both circles in the svg namespace, in order.",
      serverGates: ["a", "b"],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("svg", { width: "120", height: "30", viewBox: "0 0 120 30" }, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("rect", { width: "30", height: "30", fill: "#bbb" }) }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("g", null, /* @__PURE__ */ createElement("circle", { cx: "15", cy: "15", r: "12", fill: "teal" }), /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("rect", { x: "40", width: "30", height: "30", fill: "#ddd" }) }, /* @__PURE__ */ createElement(Suspends, { server: "b", client: "y" }, /* @__PURE__ */ createElement("circle", { cx: "55", cy: "15", r: "12", fill: "orange" }))))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    html: {
      about: "A boundary streams a div with raw inner HTML (an element, a comment and another element) plus a counter, with late client code. The raw HTML must come out unchanged and the counter must hydrate once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("div", { dangerouslySetInnerHTML: { __html: "<b>raw</b><!--c--><i>x</i>" } }), /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    memo: {
      about: "A boundary sits inside a memoized component and streams its counter late, with late client code. The page must end up with the counter inside the section, hydrated once, followed by the other counter.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(MemoSection, null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    rootBoundary: {
      about: "Two boundaries are the root of the tree, with no wrapping element: the first streams on gate a and waits on late client code, the second streams on gate b. Both counters must end up in order, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" }))), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(Suspends, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "2" }))))
    },
    wrapAbove: {
      about: "A boundary and its suspending child are wrapped in several pass-through components, one streamed gate and one late client gate. The counter must end up inside the boundary position, before the last counter, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    sameVNode: {
      about: "The same boundary element is rendered twice, in two sections, so it streams and hydrates twice and duplicate ids are expected. Both copies must end up with their counter, hydrated once each.",
      serverGates: ["a"],
      clientGates: ["x"],
      dupOk: true,
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("section", null, sharedBoundary), /* @__PURE__ */ createElement("section", null, sharedBoundary), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    useId: {
      about: "Labelled inputs using useId sit before, inside (streamed late, late client code) and after a boundary. The check renames ids in order, so it verifies each label points at its own input, not that server and client ids match.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(LabelledInput, null), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(LabelledInput, null))), /* @__PURE__ */ createElement(LabelledInput, null), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    svgImage: {
      about: "A boundary in an svg streams an image (with a data URL) and a circle late, with late client code. Both must end up in the svg namespace with the same attributes as a client render.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("svg", { width: "120", height: "30" }, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("rect", { width: "30", height: "30", fill: "#bbb" }) }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("image", { href: purpleSquare, width: "30", height: "30" }), /* @__PURE__ */ createElement("circle", { cx: "55", cy: "15", r: "12", fill: "teal" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    svgForeign: {
      about: "A boundary in an svg streams a foreignObject holding an HTML div with a counter, plus a circle, late and with late client code. The div must be HTML again inside the svg, and the counter hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("svg", { width: "200", height: "40" }, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("rect", { width: "30", height: "30", fill: "#bbb" }) }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("foreignObject", { width: "120", height: "40" }, /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement("circle", { cx: "150", cy: "20", r: "12", fill: "teal" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    svgTitle: {
      about: "A boundary in an svg streams a title and a desc whose text has angle brackets and an ampersand, plus a circle. The text must read the same as in a client render, and the circle must be drawn.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("svg", { width: "120", height: "30" }, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("rect", { width: "30", height: "30", fill: "#bbb" }) }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("title", null, "a < b & c"), /* @__PURE__ */ createElement("desc", null, "d > e"), /* @__PURE__ */ createElement("circle", { cx: "15", cy: "15", r: "12", fill: "teal" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    math: {
      about: "A boundary inside a math element streams two math elements (mi, mn) late, with a mi fallback. They must end up in the MathML namespace, in order, with no fallback left.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("math", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("mi", null, "f") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("mi", null, "x"), /* @__PURE__ */ createElement("mn", null, "1")))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    bodyInShell: {
      about: "A div in the initial response has raw HTML containing a closing body tag, and a boundary after it streams later. The page must still end up like the client render, counter hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("div", { dangerouslySetInnerHTML: { __html: "pre</body>post" } }), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    bodyInChunk: {
      about: "A streamed boundary chunk has raw HTML containing a closing body tag, followed by a counter. The chunk must still be placed correctly and the page must equal the client render, counter hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("div", { dangerouslySetInnerHTML: { __html: "pre</body>post" } }), /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    formish: {
      about: "A boundary streams a textarea, a checked checkbox, an input with a default value, a pre with leading spaces and newlines, a br and a counter. The form state and whitespace must equal a client render.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("textarea", { defaultValue: "a&b <c>" }), /* @__PURE__ */ createElement("input", { type: "checkbox", defaultChecked: true }), /* @__PURE__ */ createElement("input", { defaultValue: "v" }), /* @__PURE__ */ createElement("pre", null, "  a\nb  "), /* @__PURE__ */ createElement("br", null), /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    classBetween: {
      about: "A class component with a click handler sits inside a boundary around a counter and a late streamed counter (late client code). Both counters must hydrate once and the section must still count clicks.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(ClickableSection, null, /* @__PURE__ */ createElement(Counter, { id: "0" }), /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    // --- a component between the boundary and what suspends ---------------
    wrapFirstClient: {
      about: "Nothing streams. Inside a boundary and a pass-through component the first child waits on late client code and the second is a plain counter. Both counters must end up in order, hydrated once.",
      serverGates: [],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" })), /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    wrapMidClient: {
      about: "Inside a boundary and a pass-through, three children: one streamed late (gate a), one that waits on late client code, one plain counter. All three counters must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "0" })), /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" })), /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    wrapFirstServer: {
      about: "Inside a boundary, a pass-through holds a child streamed late (gate a) then a child waiting on late client code, followed by a plain counter. All three must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "1" })), /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "3" })), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    twoChildrenFirstClient: {
      about: "Nothing streams. A boundary has two pass-through children: the first waits on late client code, the second is a plain counter. Both counters must end up in order, hydrated once.",
      serverGates: [],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" }))), /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    // --- several boundaries ---------------------------------------------
    siblings: {
      about: "Three sibling boundaries stream on gates a, b and c; only the middle one also waits on late client code. All three counters must end up in order, hydrated once, whatever order the chunks arrive in.",
      serverGates: ["a", "b", "c"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText(1) }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "1" }))), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText(2) }, /* @__PURE__ */ createElement(Suspends, { server: "b", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText(3) }, /* @__PURE__ */ createElement(Suspends, { server: "c" }, /* @__PURE__ */ createElement(Counter, { id: "3" }))))
    },
    nested: {
      about: "An outer boundary (gate a, late client code) streams a counter and an inner boundary (gate b, other late client code). Both counters must end up in the right place, hydrated once, before the last counter.",
      serverGates: ["a", "b"],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "o") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Counter, { id: "o" }), /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "i") }, /* @__PURE__ */ createElement(Suspends, { server: "b", client: "y" }, /* @__PURE__ */ createElement(Counter, { id: "i" })))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    directNest: {
      about: "An outer boundary whose only child is an inner boundary: outer on gate a with late client code, inner on gate b with other late client code. The inner counter must end up in place, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "A") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "B") }, /* @__PURE__ */ createElement(Suspends, { server: "b", client: "y" }, /* @__PURE__ */ createElement(Counter, { id: "i" }))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    nest3: {
      about: "Three boundaries nested inside each other, streamed on gates a, b and c, with late client code on the outermost and innermost. All three counters must end up in order, hydrated once.",
      serverGates: ["a", "b", "c"],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "A") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" }), /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "B") }, /* @__PURE__ */ createElement(Suspends, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "2" }), /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "C") }, /* @__PURE__ */ createElement(Suspends, { server: "c", client: "y" }, /* @__PURE__ */ createElement(Counter, { id: "3" }))))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    fbBoundary: {
      about: "The fallback of a boundary (gate a, late client code) holds another boundary that streams on gate b. The fallback counter may show meanwhile, but the final page must show only the real content, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("div", { "data-fb": "" }, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "ff") }, /* @__PURE__ */ createElement(Suspends, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "fbin" })))) }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    outerNoRange: {
      about: "An outer boundary contains an inner boundary (streamed on gate a) and a plain counter, with no late client code on the outer one. Both counters must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "o") }, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "1" }))), /* @__PURE__ */ createElement(Counter, { id: "2" })), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    outerNoRangeLazy: {
      about: "An outer boundary holds an inner streamed boundary (gate a) and a child waiting on late client code. The client must wait for that code, then show both counters in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "o") }, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "1" }))), /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    innerPlain: {
      about: "A boundary streams on gate a and inside it an inner boundary waits only on late client code (no stream), followed by a plain counter. Both counters must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "p") }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" }))), /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    gateAbove: {
      about: "A boundary waits only on late client code and wraps three inner boundaries streamed on gates a, b and c. After the code loads, all three counters must end up in order, hydrated once.",
      serverGates: ["a", "b", "c"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "wake") }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement("div", null, ["a", "b", "c"].map((k) => /* @__PURE__ */ createElement(Boundary, { key: k, fallback: fallbackText(k) }, /* @__PURE__ */ createElement(Suspends, { server: k }, /* @__PURE__ */ createElement(Counter, { id: k }))))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    gateAboveNoWrap: {
      about: "A boundary waits only on late client code, and its children are two inner boundaries streamed on gates a and b, with no wrapping element. Both counters must end up in order, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "wake") }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, ["a", "b"].map((k) => /* @__PURE__ */ createElement(Boundary, { key: k, fallback: fallbackText(k) }, /* @__PURE__ */ createElement(Suspends, { server: k }, /* @__PURE__ */ createElement(Counter, { id: k })))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    serverWaterfall: {
      about: "Inside one boundary, a child streams on gate a and contains a second child that waits on gate b on the server and on late client code. Both counters must end up in order, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "1" }), /* @__PURE__ */ createElement(Suspends, { server: "b", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    twoInOne: {
      about: "One boundary holds two children, one on gate a with late client code x, one on gate b with late client code y. Both counters must end up in order, hydrated once, once everything has loaded.",
      serverGates: ["a", "b"],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" })), /* @__PURE__ */ createElement(Suspends, { server: "b", client: "y" }, /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    // --- the client suspends while hydrating ----------------------------
    twoInOneNoStream: {
      about: "Nothing streams. One boundary holds two children that wait on different late client code (x and y) during hydration. Both counters must end up in order, hydrated once.",
      serverGates: [],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" })), /* @__PURE__ */ createElement(Suspends, { client: "y" }, /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    lazyFirst: {
      about: "A boundary holds a child waiting on late client code, then a child streamed on gate a. Both counters must end up in order, hydrated once, after the code loads.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" })), /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    lazySecond: {
      about: "A boundary holds a child streamed on gate a, then a child waiting on late client code. Both counters must end up in order, hydrated once, after the code loads.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "1" })), /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    multiRootClient: {
      about: "Nothing streams. A boundary holds one child waiting on late client code that renders two counters. Both must end up in order, hydrated once, before the last counter.",
      serverGates: [],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("i", null, "f") }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "a" }), /* @__PURE__ */ createElement(Counter, { id: "b" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    lazyInDiv: {
      about: "A boundary streams on gate a with a div whose only child waits on late client code, then a counter. Both counters must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" }))), /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    lazyMulti: {
      about: "A boundary streams on gate a with a counter, then a group waiting on late client code (two counters), then another counter. All four counters must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "0" }), /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" }), /* @__PURE__ */ createElement(Counter, { id: "2" })), /* @__PURE__ */ createElement(Counter, { id: "3" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    lazyRef: {
      about: "A boundary streams on gate a with a b element, a counter and a child waiting on late client code. The b element must be kept, and both counters must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("b", { "data-fb": "" }, "F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement("b", null, "keep"), /* @__PURE__ */ createElement(Counter, { id: "1" }), /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "2" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    lazyNull: {
      about: "A boundary has a child waiting on late client code that renders nothing, plus an inner boundary streamed on gate a and a plain counter. Both counters must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(RendersNull, null)), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "1" }))), /* @__PURE__ */ createElement(Counter, { id: "2" })), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    lazyDeep: {
      about: "A boundary streams on gate a with a list: a counter, a nested child waiting on late client code x holding a counter and a child waiting on y, then a counter. All counters in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement("ul", null, /* @__PURE__ */ createElement("li", null, /* @__PURE__ */ createElement(Counter, { id: "0" })), /* @__PURE__ */ createElement("li", null, /* @__PURE__ */ createElement(Passthrough, null, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "1" }), /* @__PURE__ */ createElement(Suspends, { client: "y" }, /* @__PURE__ */ createElement(Counter, { id: "2" })))))), /* @__PURE__ */ createElement(Counter, { id: "3" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    resuspend: {
      about: "A boundary streams on gate a and waits on late client code x, and inside it a child waits on other late client code y. The counter must end up hydrated once, after both have loaded.",
      serverGates: ["a"],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Suspends, { client: "y" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    resuspendNoStream: {
      about: "Nothing streams. A boundary holds a child waiting on late client code x that contains a child waiting on y. The counter must end up hydrated once, after both have loaded.",
      serverGates: [],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Suspends, { client: "y" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    realLazy: {
      about: "A boundary streams on gate a with a counter, a real lazy component whose code loads late on the client, and another counter. All three must end up in order, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "0" }), /* @__PURE__ */ createElement(LazyCounter, { client: "x", id: "1" }), /* @__PURE__ */ createElement(Counter, { id: "2" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    realLazyNoStream: {
      about: "Nothing streams. A boundary holds a counter and two real lazy components whose code loads late on the client (x and y). All three counters must end up in order, hydrated once.",
      serverGates: [],
      clientGates: ["x", "y"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Counter, { id: "0" }), /* @__PURE__ */ createElement(LazyCounter, { client: "x", id: "1" }), /* @__PURE__ */ createElement(LazyCounter, { client: "y", id: "2" })), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    // --- errors and cut streams -----------------------------------------
    serverError: {
      about: "The server render fails inside a boundary (ThrowsOnServer), so the client must render that boundary itself, after late client code. The final page must show its counter, hydrated once. renderToStringAsync rejecting is expected.",
      // renderToStringAsync rejects when the server throws: that's the expected result
      asyncRejects: true,
      serverGates: [],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(ThrowsOnServer, null, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    serverErrorLate: {
      about: "A boundary fails on the server after waiting on gate a, while a second boundary streams on gate b. The client must render the failed boundary after late client code, and the second must stream. renderToStringAsync rejecting is expected.",
      // renderToStringAsync rejects when the server throws: that's the expected result
      asyncRejects: true,
      serverGates: ["a", "b"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(ThrowsOnServerLater, { server: "a" }, /* @__PURE__ */ createElement(Suspends, { client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(Suspends, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "g" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    serverErrorNested: {
      about: "An outer boundary streams on gate a (late client code), holding a counter and an inner boundary that fails on the server after gate b. The client must render the inner part. renderToStringAsync rejecting is expected.",
      // renderToStringAsync rejects when the server throws: that's the expected result
      asyncRejects: true,
      serverGates: ["a", "b"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Counter, { id: "o" }), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(ThrowsOnServerLater, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    abort: {
      about: "The server render is aborted at some point among gates a and b, so some boundaries may never arrive. The client must render what is missing (outer needs late client code) and end with all counters, hydrated once.",
      serverGates: ["a", "b", "!"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Counter, { id: "o" }), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(Suspends, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "i" })))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    clientError: {
      about: "A boundary streams a b element on gate a, but its content throws on the client, inside an error boundary. The error boundary must show caught, the error is expected, and the other counter must hydrate once.",
      serverGates: ["a"],
      clientGates: [],
      expectErrors: true,
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(ErrorBoundary, null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(ThrowsOnClient, null, /* @__PURE__ */ createElement("b", null, "srv"))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    clientErrorSibling: {
      about: "Two boundaries stream counters (gates a and b) around a child that throws on the client, all inside an error boundary. The error boundary must show caught, the error is expected, and the other counter must hydrate once.",
      serverGates: ["a", "b"],
      clientGates: [],
      expectErrors: true,
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(ErrorBoundary, null, /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(ThrowsOnClient, null, /* @__PURE__ */ createElement("b", null, "srv")), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(Suspends, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "g" }))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    // --- the tree changes while the stream is still open -----------------
    keyed: {
      about: "Three streamed boundaries in a keyed list, two waiting on late client code, are reversed while they may still be waiting. Each counter must end up in the reversed order, hydrated once.",
      serverGates: ["a", "b", "c"],
      clientGates: ["x", "y"],
      init: { order: ["a", "b", "c"] },
      actions: { reverse },
      seq: ["reverse"],
      render: (st) => /* @__PURE__ */ createElement("ul", null, st.order.map((k) => /* @__PURE__ */ createElement(Boundary, { key: k, fallback: /* @__PURE__ */ createElement("li", { "data-fb": "" }, "f", k) }, /* @__PURE__ */ createElement(Suspends, { server: k, client: k == "a" ? "x" : k == "b" ? "y" : null }, /* @__PURE__ */ createElement("li", null, /* @__PURE__ */ createElement(Counter, { id: k }))))))
    },
    keyedNoStream: {
      about: "Nothing streams. Three keyed boundaries, two waiting on late client code, are reversed while they may still be waiting. Each counter must end up in the reversed order, hydrated once.",
      serverGates: [],
      clientGates: ["x", "y"],
      init: { order: ["a", "b", "c"] },
      actions: { reverse },
      seq: ["reverse"],
      render: (st) => /* @__PURE__ */ createElement("ul", null, st.order.map((k) => /* @__PURE__ */ createElement(Boundary, { key: k, fallback: /* @__PURE__ */ createElement("li", { "data-fb": "" }, "f", k) }, /* @__PURE__ */ createElement(Suspends, { client: k == "a" ? "x" : k == "b" ? "y" : null }, /* @__PURE__ */ createElement("li", null, /* @__PURE__ */ createElement(Counter, { id: k }))))))
    },
    keyedComp: {
      about: "A keyed list has two streamed boundaries (gates a and b, one with late client code) and a plain counter, and is reversed at some point. The counters must end up in reversed order, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      init: { order: ["a", "b", "n"] },
      actions: { reverse },
      seq: ["reverse"],
      render: (st) => /* @__PURE__ */ createElement("div", null, st.order.map((k) => k == "n" ? /* @__PURE__ */ createElement(Counter, { key: "n", id: "n" }) : /* @__PURE__ */ createElement(Boundary, { key: k, fallback: fallbackText(k) }, /* @__PURE__ */ createElement(Suspends, { server: k, client: k == "a" ? "x" : null }, /* @__PURE__ */ createElement(Counter, { id: k })))))
    },
    keyedGrow: {
      about: "A keyed list of two streamed boundaries (gates a and b, one with late client code) gets a counter added at the front at some point. The new counter must be first, others in order, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      init: { order: ["a", "b"] },
      actions: { grow: (st) => ({ order: ["n", ...st.order] }) },
      seq: ["grow"],
      render: (st) => /* @__PURE__ */ createElement("div", null, st.order.map((k) => k == "n" ? /* @__PURE__ */ createElement(Counter, { key: "n", id: "n" }) : /* @__PURE__ */ createElement(Boundary, { key: k, fallback: fallbackText(k) }, /* @__PURE__ */ createElement(Suspends, { server: k, client: k == "a" ? "x" : null }, /* @__PURE__ */ createElement(Counter, { id: k })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    toggle: {
      about: "A streamed boundary (gate a, late client code) is hidden and then shown again by actions while it may still be loading. Its counter must end up shown once, and the other counter hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      init: { show: true },
      actions: { hide: () => ({ show: false }), show: () => ({ show: true }) },
      seq: ["hide", "show"],
      render: (st) => /* @__PURE__ */ createElement("div", null, st.show && /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    hideOnly: {
      about: "A streamed boundary (gate a, late client code) is hidden by an action, while a second boundary streams on gate b. The hidden counter must be gone, and the other counters hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      init: { show: true },
      actions: { hide: () => ({ show: false }) },
      seq: ["hide"],
      render: (st) => /* @__PURE__ */ createElement("div", null, st.show && /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(Suspends, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "g" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    hideNested: {
      about: "An inner boundary (gate b, late client code) inside a streamed outer boundary (gate a) is hidden by an action. After it, the outer counters must remain in order, hydrated once, and the inner one must be gone.",
      serverGates: ["a", "b"],
      clientGates: ["x"],
      init: { show: true },
      actions: { hide: () => ({ show: false }) },
      seq: ["hide"],
      render: (st) => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "o" }), st.show && /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(Suspends, { server: "b", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "p" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    rekey: {
      about: "The section wrapping a streamed boundary (gate a, late client code) gets a new key by an action, so its content is remounted. The page must end with one fresh counter in the section, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      init: { k: 1 },
      actions: { rekey: (st) => ({ k: st.k + 1 }) },
      seq: ["rekey"],
      render: (st) => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("section", { key: st.k }, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" })))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    later: {
      about: "An action, possibly after hydration, makes a child inside a streamed boundary (gate a, late client code x) suspend on other late client code. The page must settle with the counter shown, hydrated once.",
      serverGates: ["a"],
      clientGates: ["x", "late"],
      init: { on: false },
      actions: { susp: () => ({ on: true }) },
      seq: ["susp"],
      render: (st) => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(Counter, { id: "in" }), /* @__PURE__ */ createElement(SuspendsLater, { on: st.on }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    laterNested: {
      about: "An action makes a child of the streamed outer boundary (gate a) suspend on late client code, at any point, while an inner boundary streams on gate b. All counters must end up in order, hydrated once.",
      serverGates: ["a", "b"],
      clientGates: ["late"],
      init: { on: false },
      actions: { susp: () => ({ on: true }) },
      seq: ["susp"],
      render: (st) => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a" }, /* @__PURE__ */ createElement(Counter, { id: "o" }), /* @__PURE__ */ createElement(SuspendsLater, { on: st.on }), /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("G") }, /* @__PURE__ */ createElement(Suspends, { server: "b" }, /* @__PURE__ */ createElement(Counter, { id: "i" }))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    context: {
      about: "A context value changes with each re-render and is read both inside a streamed boundary (gate a, late client code) and outside it. Both readers must show the latest value, and the counter hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: (st, tick) => /* @__PURE__ */ createElement(TickContext.Provider, { value: tick }, /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement(ShowTick, null), /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(ShowTick, null)))
    },
    tickProp: {
      about: "A prop on the outer div and a text inside a streamed boundary (gate a, late client code) both show the re-render counter. Both must show the latest value, and the counters hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: (st, tick) => /* @__PURE__ */ createElement("div", { "data-t": tick }, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("span", null, "t", tick), /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    },
    tickAttr: {
      about: "An attribute and a title inside a streamed boundary (gate a, late client code) show the re-render counter. Both must show the latest value after re-renders, with the counters hydrated once.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: (st, tick) => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("span", { "data-t": tick, title: "t" + tick }, "attr"), /* @__PURE__ */ createElement(Counter, { id: "in" }))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    }
  };
  Object.assign(scenarios, {
    extNode: {
      about: "A boundary streams three children, while an extension adds a node right after the chunk while it is still streaming (each chunk is cut in two). The chunk must still be patched whole, in order.",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement(Boundary, { fallback: fallbackText("F") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("p", null, "one"), /* @__PURE__ */ createElement(Counter, { id: "in" }), /* @__PURE__ */ createElement("p", null, "two"))), /* @__PURE__ */ createElement(Counter, { id: "after" })),
      ext: true,
      split: 1
    },
    extNodeNested: {
      ...scenarios.nested,
      about: "nested, while an extension adds a node right after each chunk while it is still streaming (every write is cut in two). Both chunks must still be patched whole.",
      ext: true,
      split: 1
    },
    foreignScript: {
      ...scenarios.basic,
      about: "basic, but another script takes the chunks and drops them, so nothing ever patches the range. Once the document loads the boundary must render on the client instead of waiting forever.",
      foreign: true
    },
    foreignScriptNested: {
      ...scenarios.nested,
      about: "nested, but another script takes the chunks and drops them. Both boundaries must render on the client once the document loads.",
      foreign: true
    },
    moduleHydrate: {
      ...scenarios.basic,
      about: "basic, hydrated when the response is parsed but before DOMContentLoaded, as a module script would.",
      interactive: true
    },
    moduleHydrateCut: {
      ...scenarios.nested,
      about: "nested, hydrated when the response is parsed but before DOMContentLoaded, with the response often cut off first: a range still pending then must render on the client.",
      interactive: true,
      cut: 0.6
    },
    annotationXml: {
      about: "A boundary inside a MathML annotation-xml with MathML content (encoding MathML-Content). Its content must stay in the MathML namespace. (Not text/html: Preact's client render keeps that in MathML too, unlike the HTML parser.)",
      serverGates: ["a"],
      clientGates: ["x"],
      render: () => /* @__PURE__ */ createElement("div", null, /* @__PURE__ */ createElement("math", null, /* @__PURE__ */ createElement("semantics", null, /* @__PURE__ */ createElement("mi", null, "x"), /* @__PURE__ */ createElement("annotation-xml", { encoding: "MathML-Content" }, /* @__PURE__ */ createElement(Boundary, { fallback: /* @__PURE__ */ createElement("ci", null, "f") }, /* @__PURE__ */ createElement(Suspends, { server: "a", client: "x" }, /* @__PURE__ */ createElement("apply", null, /* @__PURE__ */ createElement("ci", null, "y"))))))), /* @__PURE__ */ createElement(Counter, { id: "z" }))
    }
  });
  function App({ name, ctl }) {
    const sc = scenarios[name];
    const [st, setSt] = useState(sc.init || {});
    const [tick, setTick] = useState(0);
    useEffect(() => {
      if (!ctl) return;
      ctl.impl = {
        act: (a) => setSt((s) => ({ ...s, ...sc.actions[a](s) })),
        bump: () => setTick((t) => t + 1)
      };
      for (const [m, a] of ctl.q.splice(0)) ctl.impl[m](a);
    }, []);
    return sc.render(st, tick);
  }
  function Doc({ name, ctl, inner }) {
    const children = /* @__PURE__ */ createElement(Fragment, null, /* @__PURE__ */ createElement("head", null, /* @__PURE__ */ createElement("title", null, "t")), /* @__PURE__ */ createElement("body", null, /* @__PURE__ */ createElement("div", { id: "root" }, /* @__PURE__ */ createElement(App, { name, ctl }))));
    return inner ? children : /* @__PURE__ */ createElement("html", null, children);
  }

  // client-entry.jsx
  var SKIP = /^(script|template|link|style|preact-island|ext-node)$/;
  function ser(n) {
    let o = "";
    for (const c of n.childNodes) {
      if (c.nodeType == 3) o += c.data;
      else if (c.nodeType == 1 && !SKIP.test(c.localName) && !c.hidden) {
        const a = [...c.attributes].filter((a2) => a2.name != "style" || a2.value).map((a2) => `${a2.name}="${a2.value}"`).sort().join(" ");
        const ns = c.namespaceURI, tag = (ns.endsWith("xhtml") ? "" : ns.endsWith("svg") ? "svg:" : "math:") + c.localName;
        o += `<${tag}${a ? " " + a : ""}>${ser(c)}</${tag}>`;
      }
    }
    return o;
  }
  function mk(name, root, hyd, onRecoverable, doc) {
    const ctl = { q: [] };
    for (const m of ["act", "bump"])
      ctl[m] = (a) => ctl.impl ? ctl.impl[m](a) : ctl.q.push([m, a]);
    if (doc) mount(/* @__PURE__ */ createElement(Doc, { name, ctl, inner: FW == "preact" }), root.ownerDocument, hyd, onRecoverable);
    else mount(/* @__PURE__ */ createElement(App, { name, ctl }), root, hyd, onRecoverable);
    return ctl;
  }
  window.__H = { ser, mk, gate, env, scenarios, FW };
})();
