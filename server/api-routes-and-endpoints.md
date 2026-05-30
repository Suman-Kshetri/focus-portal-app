# API Routes & Endpoints

> Frontend-oriented API reference. Every endpoint table uses the same
> columns so URLs can be copied directly into frontend API clients.

## Table columns

  Column            Meaning
  ----------------- ------------------------------------------------
  **Method**        HTTP request method.
  **URL**           Full route path as documented.
  **Auth**          Whether authentication is required.
  **Middleware**    Express middleware applied before the handler.
  **Handler**       Controller function or handler reference.
  **Description**   What the endpoint does.


------------------------------------------------------------------------

## 1. User Endpoints

**Router:** `userRouter`\
**Mount path:** `/users`\
**Source:** `modules/user/user.routes.ts`

  ---------------------------------------------------------------------------------------------------------------------
       Method      URL                                Auth       Middleware       Handler               Description
  ---------------- ---------------------------- ---------------- ---------------- --------------------- ---------------
       `GET`       `/users/profile/:username`          No        ---              `getUserProfile`      Get a public
                                                                                                        user profile by
                                                                                                        username.

       `GET`       `/users/me`                        Yes        `authenticate`   `getCurrentUser`      Get the
                                                                                                        currently
                                                                                                        authenticated
                                                                                                        user.

       `POST`      `/users/sync`                      Yes        `authenticate`   `syncUser`            Synchronize the
                                                                                                        authenticated
                                                                                                        user.

       `PUT`       `/users/profile/`                  Yes        `authenticate`   `updateUserProfile`   Update the
                                                                                                        authenticated
                                                                                                        user's profile.
  ---------------------------------------------------------------------------------------------------------------------

## 2. Follow Endpoints

**Router:** `followRouter`\
**Mount path:** `/users`\
**Source:** `modules/follow/follow.routes.ts`

  -------------------------------------------------------------------------------------------------------------------
       Method      URL                                  Auth       Middleware       Handler             Description
  ---------------- ------------------------------ ---------------- ---------------- ------------------- -------------
       `GET`       `/users/:username/followers`          No        ---              `getFollowers`      List a user's
                                                                                                        followers.

       `GET`       `/users/:username/following`          No        ---              `getFollowing`      List users
                                                                                                        followed by a
                                                                                                        user.

       `GET`       `/users/:username/follow`            Yes        `authenticate`   `getFollowStatus`   Check whether
                                                                                                        the current
                                                                                                        user follows
                                                                                                        the specified
                                                                                                        user.

       `POST`      `/users/:username/follow`            Yes        `authenticate`   `followUser`        Follow a
                                                                                                        user.

      `DELETE`     `/users/:username/follow`            Yes        `authenticate`   `unfollowUser`      Unfollow a
                                                                                                        user.
  -------------------------------------------------------------------------------------------------------------------

## 3. Notification Endpoints

**Router mount:** `/notifications` (as represented by the supplied
endpoint paths)

  -----------------------------------------------------------------------------------------------------------------------
       Method      URL                                   Auth       Middleware       Handler             Description
  ---------------- ------------------------------- ---------------- ---------------- ------------------- ----------------
       `GET`       `/notifications/`                     Yes        `authenticate`   `noc.list`          List
                                                                                                         notifications.

       `GET`       `/notifications/unread-count`         Yes        `authenticate`   `noc.unreadCount`   Get the unread
                                                                                                         notification
                                                                                                         count.

      `PATCH`      `/notifications/read-all`             Yes        `authenticate`   `noc.markAllRead`   Mark all
                                                                                                         notifications as
                                                                                                         read.

      `PATCH`      `/notifications/:id/read`             Yes        `authenticate`   `noc.markRead`      Mark one
                                                                                                         notification as
                                                                                                         read.

      `DELETE`     `/notifications/:id`                  Yes        `authenticate`   `noc.remove`        Delete a
                                                                                                         notification.
  -----------------------------------------------------------------------------------------------------------------------

## 4. Question Endpoints

**Router mount:** `/questions` (as represented by the supplied endpoint
paths)

### 4.1 Questions

  --------------------------------------------------------------------------------------------------------------
       Method      URL                      Auth       Middleware               Handler            Description
  ---------------- ------------------ ---------------- ------------------------ ------------------ -------------
       `GET`       `/questions/`            Yes        `authenticate`,          `listQuestions`    List
                                                       `attachViewer`                              questions.

       `POST`      `/questions/`            Yes        `authenticate`,          `createQuestion`   Create a
                                                       `attachViewer`,                             question,
                                                       `uploadQuestionImages`                      including
                                                                                                   image upload.

       `GET`       `/questions/:id`         Yes        `authenticate`,          `getQuestion`      Get a single
                                                       `attachViewer`                              question.

      `PATCH`      `/questions/:id`         Yes        `authenticate`,          `updateQuestion`   Update a
                                                       `attachViewer`,                             question,
                                                       `uploadQuestionImages`                      including
                                                                                                   image upload.

      `DELETE`     `/questions/:id`         Yes        `authenticate`,          `deleteQuestion`   Delete a
                                                       `attachViewer`                              question.
  --------------------------------------------------------------------------------------------------------------

### 4.2 Question Votes

  ----------------------------------------------------------------------------------------------------------------
       Method      URL                           Auth       Middleware        Handler                Description
  ---------------- ----------------------- ---------------- ----------------- ---------------------- -------------
       `PUT`       `/questions/:id/vote`         Yes        `authenticate`,   `voteQuestion`         Cast or
                                                            `attachViewer`                           update a vote
                                                                                                     on a
                                                                                                     question.

      `DELETE`     `/questions/:id/vote`         Yes        `authenticate`,   `removeQuestionVote`   Remove the
                                                            `attachViewer`                           current
                                                                                                     user's vote.
  ----------------------------------------------------------------------------------------------------------------

### 4.3 Answers Nested Under Questions

  ---------------------------------------------------------------------------------------------------------------------------
       Method      URL                                      Auth       Middleware        Handler            Description
  ---------------- ---------------------------------- ---------------- ----------------- ------------------ -----------------
       `GET`       `/questions/:id/answers`                 Yes        `authenticate`,   `listAnswers`      List answers for
                                                                       `attachViewer`                       a question.

       `POST`      `/questions/:id/answers`                 Yes        `authenticate`,   `createAnswer`     Post an answer to
                                                                       `attachViewer`                       a question.

       `PUT`       `/questions/:id/accepted-answer`         Yes        `authenticate`,   `acceptAnswer`     Mark an answer as
                                                                       `attachViewer`                       accepted.

      `DELETE`     `/questions/:id/accepted-answer`         Yes        `authenticate`,   `unacceptAnswer`   Remove the
                                                                       `attachViewer`                       accepted-answer
                                                                                                            mark.
  ---------------------------------------------------------------------------------------------------------------------------

## 5. Answer Endpoints

**Router:** `answerRoute`\
**Source:** uploaded `answer.route.ts`

The router applies both middleware functions to every route:

``` ts
answerRoute.use(authenticate, attachViewer);
```

The uploaded file defines the following route paths:

  ------------------------------------------------------------------------------------------------------------
       Method      URL (assuming mount         Auth       Middleware        Handler              Description
                   at `/answers`)                                                                
  ---------------- --------------------- ---------------- ----------------- -------------------- -------------
      `PATCH`      `/answers/:id`              Yes        `authenticate`,   `updateAnswer`       Update an
                                                          `attachViewer`                         existing
                                                                                                 answer.

      `DELETE`     `/answers/:id`              Yes        `authenticate`,   `deleteAnswer`       Delete an
                                                          `attachViewer`                         existing
                                                                                                 answer.

       `PUT`       `/answers/:id/vote`         Yes        `authenticate`,   `voteAnswer`         Cast or
                                                          `attachViewer`                         update a vote
                                                                                                 on an answer.

      `DELETE`     `/answers/:id/vote`         Yes        `authenticate`,   `removeAnswerVote`   Remove the
                                                          `attachViewer`                         current
                                                                                                 user's vote
                                                                                                 from an
                                                                                                 answer.
  ------------------------------------------------------------------------------------------------------------

> **Important:** `/answers` is an assumed mount path for frontend
> readability. The uploaded `answer.route.ts` only defines `/:id` and
> `/:id/vote`; check the root router for the actual mount path before
> using these URLs.

------------------------------------------------------------------------

## 6. Frontend Integration Notes

-   Use the **URL** column as the route path in your frontend API
    service.
-   Replace `:id` with the resource ID and `:username` with the user's
    username.
-   Send credentials or the expected authorization token for endpoints
    marked **Auth: Yes**.
-   For image upload endpoints, use the request format expected by
    `uploadQuestionImages` (typically multipart form data, but confirm
    the middleware configuration).
-   Keep the HTTP method exactly as documented.

## 7. Route Responsibility Summary

  -----------------------------------------------------------------------
  Router                              Responsibilities
  ----------------------------------- -----------------------------------
  `userRouter`                        Public profiles, current user,
                                      synchronization, profile updates.

  `followRouter`                      Followers, following, follow
                                      status, follow and unfollow.

  Notification router                 List, unread count, mark read,
                                      delete notifications.

  Question router                     Question CRUD, question votes,
                                      answer listing/creation,
                                      accepted-answer management.

  `answerRoute`                       Update/delete answers and answer
                                      votes.
  -----------------------------------------------------------------------

------------------------------------------------------------------------

*This reference is based on the supplied endpoint list and uploaded
`answer.route.ts`. Any mount path not confirmed by those sources is
explicitly marked as an assumption.*
